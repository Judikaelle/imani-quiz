import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { duelAnswer, duelSession, soloAnswer, soloSession } from "@/lib/db/schema";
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
export async function listDuelHistory(
  username: string,
  { avecDebug = false }: { avecDebug?: boolean } = {},
): Promise<DuelHistoryRow[]> {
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
        // Les parties fabriquées par le mode debug n'y figurent pas — sauf
        // pour la liste du Système, qui est là pour les retrouver.
        avecDebug ? undefined : eq(duelSession.debug, false),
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
  const byId = await getQuestionsByIds([...new Set(sessions.flatMap((s) => s.questionIds))]);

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
  // Duels et entraînement confondus : la calibration mesure une connaissance
  // de soi, pas une performance contre quelqu'un. Une annonce tenue seul vaut
  // exactement celle tenue face à un adversaire.
  const rows = [
    ...(await db
      .select({ confidence: duelAnswer.confidence, correct: duelAnswer.correct })
      .from(duelAnswer)
      // Une annonce fabriquée par le mode debug ne dit rien de soi.
      .innerJoin(duelSession, eq(duelSession.id, duelAnswer.duelSessionId))
      .where(and(eq(duelAnswer.username, username), eq(duelSession.debug, false)))
      .all()),
    ...(await db
      .select({ confidence: soloAnswer.confidence, correct: soloAnswer.correct })
      .from(soloAnswer)
      .innerJoin(soloSession, eq(soloSession.id, soloAnswer.soloSessionId))
      .where(eq(soloSession.username, username))
      .all()),
  ];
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

/**
 * Une question ratée, et de quoi ne plus la rater.
 *
 * Rejouer ses erreurs vaut mieux que relire ses réussites, à condition d'avoir
 * sous les yeux ce qui manquait au moment de répondre : la bonne réponse,
 * l'explication, et surtout le moyen mnémotechnique — c'est lui qui fait
 * qu'une réponse tient, plutôt que de se re-tromper au duel suivant.
 */
export interface DuelMistake {
  questionId: string;
  question: string;
  answer: string;
  explanation: string | null;
  /** L'astuce de rétention, écrite à la main sur la fiche (voir quiz_question.mnemonic). */
  mnemonic: string | null;
  /** Ce qui a été répondu la dernière fois qu'on s'est trompé. */
  choice: string | null;
  /**
   * La certitude annoncée lors de cette erreur-là.
   *
   * Une erreur commise « certain » et une erreur commise « au hasard » ne
   * demandent pas le même travail : la première est une croyance fausse, et
   * c'est la plus coûteuse — on ne la remet pas en question, donc on ne la
   * corrige pas toute seule. La seconde n'est qu'un trou.
   *
   * Nulle quand la question s'est refermée sans qu'on ait misé : le chrono
   * peut trancher avant l'annonce.
   */
  confidence: Confidence | null;
  /** Pourquoi cette proposition-là était fausse, quand la fiche le dit. */
  choiceNote: string | null;
  /** Nombre de fois où cette question a été ratée. */
  times: number;
  lastMissedAt: Date;
  /**
   * La dernière rencontre avec cette question a-t-elle été juste ?
   *
   * Une erreur corrigée reste au journal — c'est ce qui permet de voir qu'on
   * a appris — mais elle n'a plus à réclamer la même attention.
   */
  recovered: boolean;
  documentTitle: string;
  documentSlug: string;
}

/** Toutes les questions ratées par ce joueur, la plus récemment ratée en tête. */
export async function listDuelMistakes(username: string): Promise<DuelMistake[]> {
  const db = getDuelDb();
  // Toutes les réponses, pas seulement les fausses : c'est la dernière
  // rencontre qui dit si l'erreur a été corrigée depuis.
  //
  // Trié sur la clé auto-incrémentée et non sur createdAt : Drizzle stocke
  // les horodatages à la seconde, et deux réponses de la même seconde ne
  // s'ordonnent donc pas entre elles. La clé, elle, ne ment pas.
  const enDuel = await db
    .select({
      id: duelAnswer.id,
      questionId: duelAnswer.questionId,
      correct: duelAnswer.correct,
      choice: duelAnswer.choice,
      confidence: duelAnswer.confidence,
      createdAt: duelAnswer.createdAt,
    })
    .from(duelAnswer)
    // Pas d'erreurs à rejouer tirées d'une partie fabriquée par le debug.
    .innerJoin(duelSession, eq(duelSession.id, duelAnswer.duelSessionId))
    .where(and(eq(duelAnswer.username, username), eq(duelSession.debug, false)))
    .orderBy(desc(duelAnswer.id))
    .all();

  // Les séances d'entraînement comptent autant : une question ratée seul est
  // une question ratée. La table solo_answer ne porte pas le compte — il est
  // sur la séance — d'où la jointure.
  const enSolo = await db
    .select({
      id: soloAnswer.id,
      questionId: soloAnswer.questionId,
      correct: soloAnswer.correct,
      choice: soloAnswer.choice,
      confidence: soloAnswer.confidence,
      createdAt: soloAnswer.createdAt,
    })
    .from(soloAnswer)
    .innerJoin(soloSession, eq(soloSession.id, soloAnswer.soloSessionId))
    .where(eq(soloSession.username, username))
    .orderBy(desc(soloAnswer.id))
    .all();

  // Les deux clés auto-incrémentées viennent de tables différentes et ne se
  // comparent pas entre elles : on retombe sur l'horodatage pour fusionner,
  // en gardant l'ordre par clé à l'intérieur de chaque source. Deux réponses
  // de la même seconde dans les deux tables supposeraient de jouer un duel et
  // une séance en même temps.
  const rows = [...enDuel, ...enSolo].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  interface Suivi {
    times: number;
    lastMissedAt: Date;
    choice: string | null;
    confidence: Confidence | null;
    /** L'issue de la rencontre la plus récente — la première ligne vue, l'ordre étant décroissant. */
    recovered: boolean;
    /** La dernière erreur a-t-elle déjà été relevée ? */
    erreurVue: boolean;
  }
  const parQuestion = new Map<string, Suivi>();
  for (const row of rows) {
    let suivi = parQuestion.get(row.questionId);
    if (!suivi) {
      suivi = {
        times: 0,
        lastMissedAt: row.createdAt,
        choice: null,
        confidence: null,
        recovered: row.correct,
        erreurVue: false,
      };
      parQuestion.set(row.questionId, suivi);
    }
    if (row.correct) continue;
    suivi.times += 1;
    if (!suivi.erreurVue) {
      suivi.lastMissedAt = row.createdAt;
      suivi.choice = row.choice;
      suivi.confidence = (row.confidence as Confidence | null) ?? null;
      suivi.erreurVue = true;
    }
  }

  const ratees = [...parQuestion.entries()].filter(([, s]) => s.times > 0);
  if (ratees.length === 0) return [];

  const questions = await getQuestionsByIds(ratees.map(([id]) => id));
  return ratees
    .flatMap(([id, suivi]) => {
      const q = questions.get(id);
      // Une question retirée du corpus depuis : on ne peut plus rien en dire,
      // et une ligne vide n'apprendrait rien.
      if (!q) return [];
      return [
        {
          questionId: id,
          question: q.question,
          answer: q.answer,
          explanation: q.explanation,
          mnemonic: q.mnemonic,
          choice: suivi.choice,
          confidence: suivi.confidence,
          choiceNote: suivi.choice ? (q.choiceNotes?.[suivi.choice] ?? null) : null,
          times: suivi.times,
          lastMissedAt: suivi.lastMissedAt,
          recovered: suivi.recovered,
          documentTitle: q.documentTitle,
          documentSlug: q.documentSlug,
        } satisfies DuelMistake,
      ];
    })
    .sort((a, b) => b.lastMissedAt.getTime() - a.lastMissedAt.getTime());
}
