import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { playerName } from "@/lib/duel/display";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds, scoreDuel } from "@/lib/duel/scoring";
import { type Confidence, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";

export interface DuelHistoryRow {
  id: string;
  opponent: string | null;
  myScore: number;
  opponentScore: number;
  totalQuestions: number;
  theme: string | null;
  createdAt: Date;
}

/** Past finished duels this user played, most recent first — each row links to /quiz/duel/[id], which already renders the full results screen for a finished duel. */
export async function listDuelHistory(username: string): Promise<DuelHistoryRow[]> {
  const db = getDuelDb();
  const sessions = await db
    .select()
    .from(duelSession)
    .where(
      and(
        eq(duelSession.status, "finished"),
        // Une manche de Playoffs est une duel_session comme une autre, et se
        // retrouvait listée ici comme un duel à part entière : un BO3 ajoutait
        // trois lignes à l'historique des duels, faussait le bilan V/D/N, et
        // chaque ligne menait vers /duel/[id] — la manche détachée de son
        // match. Les matchs ont leur propre historique (listDuelMatchHistory).
        isNull(duelSession.matchId),
        or(eq(duelSession.hostUsername, username), eq(duelSession.guestUsername, username)),
      ),
    )
    .orderBy(desc(duelSession.createdAt))
    .all();
  if (sessions.length === 0) return [];

  const answers = await db
    .select()
    .from(duelAnswer)
    .where(
      inArray(
        duelAnswer.duelSessionId,
        sessions.map((s) => s.id),
      ),
    )
    .all();

  // Points depend on each question's own clock, which depends on its text —
  // fetched once for every question across every past duel rather than per
  // session.
  const byId = await getQuestionsByIds(db, [...new Set(sessions.flatMap((s) => s.questionIds))]);

  return sessions.map((s) => {
    const isHost = s.hostUsername === username;
    const scored = scoreDuel(
      s.questionIds,
      s.hostUsername,
      s.guestUsername,
      answers.filter((a) => a.duelSessionId === s.id),
      (qid) => questionTimerSeconds(byId.get(qid) ?? null, s.timerSeconds) * 1000,
    );
    return {
      id: s.id,
      // Le nom lisible, pas l'identité technique : un compte de démo
      // s'appelle « demo:Tony|bbb222 » en base, et c'est tel quel que
      // l'historique l'affichait. playerName fait déjà ce ménage partout
      // ailleurs (lib/duel/display.ts).
      opponent: playerName(isHost ? s.guestUsername : s.hostUsername),
      myScore: isHost ? scored.host.points : scored.guest.points,
      opponentScore: isHost ? scored.guest.points : scored.host.points,
      totalQuestions: s.questionIds.length,
      theme: s.theme,
      createdAt: s.createdAt,
    };
  });
}

export interface DuelThemeStat {
  theme: string;
  wins: number;
  losses: number;
  draws: number;
}

export interface DuelStats {
  wins: number;
  losses: number;
  draws: number;
  /** Consecutive wins/losses counting back from the most recent duel — null holder means the streak-breaking draw is the most recent result. */
  currentStreak: { result: "wins" | "losses"; length: number } | null;
  longestWinStreak: number;
  byTheme: DuelThemeStat[];
}

/** Win/loss record, streaks, and per-theme breakdown against the opponent — history is already sorted most-recent-first, reused here rather than re-querying. */
export async function getDuelStats(username: string): Promise<DuelStats> {
  const history = await listDuelHistory(username);

  let wins = 0;
  let losses = 0;
  let draws = 0;
  // history is most-recent-first — extending stops (freezes) at the first
  // entry that breaks the run, which is exactly "streak counting back from
  // today" and needs no explicit reset once broken.
  let currentStreak: DuelStats["currentStreak"] = null;
  let longestWinStreak = 0;
  const byThemeMap = new Map<string, DuelThemeStat>();

  history.forEach((h, i) => {
    const result: "wins" | "losses" | "draws" =
      h.myScore > h.opponentScore ? "wins" : h.myScore < h.opponentScore ? "losses" : "draws";
    if (result === "wins") wins++;
    else if (result === "losses") losses++;
    else draws++;

    if (i === 0) {
      currentStreak = result === "draws" ? null : { result, length: 1 };
    } else if (currentStreak && result === currentStreak.result) {
      currentStreak.length++;
    }

    const themeSlug = h.theme ?? "culture-generale";
    const stat = byThemeMap.get(themeSlug) ?? { theme: themeSlug, wins: 0, losses: 0, draws: 0 };
    stat[result]++;
    byThemeMap.set(themeSlug, stat);
  });

  // Longest win streak needs chronological (oldest-first) order, unlike
  // everything above.
  let runningWinStreak = 0;
  for (const h of [...history].reverse()) {
    if (h.myScore > h.opponentScore) {
      runningWinStreak++;
      longestWinStreak = Math.max(longestWinStreak, runningWinStreak);
    } else {
      runningWinStreak = 0;
    }
  }

  return {
    wins,
    losses,
    draws,
    currentStreak,
    longestWinStreak,
    byTheme: [...byThemeMap.values()].sort((a, b) => b.wins + b.losses + b.draws - (a.wins + a.losses + a.draws)),
  };
}

export interface DuelCalibrationBucket {
  confidence: Confidence;
  total: number;
  correct: number;
  accuracy: number | null;
}

const MIN_DUEL_CALIBRATION_SAMPLE = 5;

/** Same "confidence vs. actual accuracy" read as getCalibration in lib/quiz/queries.ts, scoped to duel answers — real-time pressure makes overconfidence a different (often worse) failure mode than solo quiz. */
export async function getDuelCalibration(username: string): Promise<DuelCalibrationBucket[]> {
  const db = getDuelDb();
  const rows = await db
    .select({ confidence: duelAnswer.confidence, correct: duelAnswer.correct })
    .from(duelAnswer)
    .where(and(eq(duelAnswer.username, username)))
    .all();
  const withConfidence = rows.filter((r): r is { confidence: Confidence; correct: boolean } => r.confidence !== null);

  return CONFIDENCE_OPTIONS.map(({ value: confidence }) => {
    const subset = withConfidence.filter((r) => r.confidence === confidence);
    const correct = subset.filter((r) => r.correct).length;
    return {
      confidence,
      total: subset.length,
      correct,
      accuracy: subset.length >= MIN_DUEL_CALIBRATION_SAMPLE ? correct / subset.length : null,
    };
  });
}
