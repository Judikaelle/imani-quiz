import { desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { document, duelSession, quizQuestion } from "@/lib/db/schema";
import { DEMO_QUESTIONS, isDemoQuestionId } from "@/lib/duel/demo-questions";
import { getDuelDb } from "@/lib/duel/db";
import { mettreEnCache, questionsEnCache } from "@/lib/duel/cache-questions";
import { collectQuestionIdsWithTypes, matchesTheme, shuffled, type SessionQuestion } from "@/lib/quiz/queries";

/**
 * Duels not to draw from again. Five covers an evening's play, which is when
 * a repeat is actually noticed — "on a eu la même question dans les deux".
 */
const DUEL_NO_REPEAT_SESSIONS = 5;

/**
 * Picks the questions for a new duel, avoiding those the last few duels
 * already used.
 *
 * A uniform draw looks fair per duel and isn't over a run of them: ten
 * questions drawn twice from the ~2900-question mixed pool collide about 3 %
 * of the time, and on a single subject — 100 to 200 questions — that rises to
 * 40-67 %. The solo quiz already guards against this with a recency penalty;
 * duels had nothing.
 *
 * The exclusion window narrows rather than being all-or-nothing, so a small
 * subject still yields a full round instead of falling straight back to an
 * unconstrained draw.
 */
/** Exported for lib/duel/match.ts, which draws each match round's questions the same way createDuel does. */
export async function pickDuelQuestions(count: number, mode: "qcm" | "libre", theme: string | null): Promise<string[]> {
  // Deux bases : le pool de questions appartient au contenu, la fenêtre de
  // non-répétition regarde les duels récents.
  const db = getDuelDb();
  const all = await collectQuestionIdsWithTypes(getDb());
  const pool = all.filter((q) => q.mode === mode && matchesTheme(q.types, theme ?? "culture-generale"));

  const recent = await db
    .select({ questionIds: duelSession.questionIds })
    .from(duelSession)
    .orderBy(desc(duelSession.createdAt))
    .limit(DUEL_NO_REPEAT_SESSIONS)
    .all();

  for (let keep = recent.length; keep > 0; keep--) {
    const used = new Set(recent.slice(0, keep).flatMap((r) => r.questionIds));
    const fresh = pool.filter((q) => !used.has(q.id));
    if (fresh.length >= count) {
      return shuffled(fresh)
        .slice(0, count)
        .map((q) => q.id);
    }
  }

  return shuffled(pool)
    .slice(0, count)
    .map((q) => q.id);
}

/**
 * Raw (unshuffled — choices keep their authored order) question rows by id,
 * for the duel's live state. Exported for lib/duel/match.ts.
 *
 * Single point of resolution for both pools: ids from the demo set
 * (lib/duel/demo-questions.ts) are answered locally, everything else goes
 * through the usual quiz_question/document join. Every caller downstream —
 * getDuelState, listDuelHistory, scoreMatchRounds — inherits demo support
 * for free from this one function.
 */
export async function getQuestionsByIds(ids: string[]): Promise<Map<string, SessionQuestion>> {
  if (ids.length === 0) return new Map();
  const demoIds = new Set(ids.filter(isDemoQuestionId));

  const result = new Map<string, SessionQuestion>();
  for (const question of DEMO_QUESTIONS) {
    if (demoIds.has(question.id)) result.set(question.id, question);
  }

  // Ce qu'on a déjà lu récemment. Le sondage repasse ici une fois par seconde
  // et par joueur pour un contenu qui ne bouge pas — voir cache-questions.ts.
  const dejaLues = questionsEnCache(ids.filter((id) => !demoIds.has(id)));
  for (const [id, question] of dejaLues) result.set(id, question);
  const realIds = ids.filter((id) => !demoIds.has(id) && !dejaLues.has(id));

  if (realIds.length > 0) {
    // getDb() et non la base reçue de l'appelant : ces lignes sont du
    // contenu, et six appelants sur six passaient celle des duels.
    const rows = await getDb()
      .select({
        id: quizQuestion.id,
        mode: quizQuestion.mode,
        question: quizQuestion.question,
        choices: quizQuestion.choices,
        answer: quizQuestion.answer,
        acceptedAnswers: quizQuestion.acceptedAnswers,
        explanation: quizQuestion.explanation,
        image: quizQuestion.image,
        mnemonic: quizQuestion.mnemonic,
        choiceNotes: quizQuestion.choiceNotes,
        documentId: document.id,
        documentTitle: document.title,
        documentSlug: document.slug,
      })
      .from(quizQuestion)
      .innerJoin(document, eq(document.id, quizQuestion.documentId))
      .where(inArray(quizQuestion.id, realIds))
      .all();
    for (const row of rows) result.set(row.id, row);
    mettreEnCache(rows);
  }

  return result;
}
