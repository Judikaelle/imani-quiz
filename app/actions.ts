"use server";

import { getDb } from "@/lib/db/client";
import { quizAttempt, quizSession } from "@/lib/db/schema";
import { isDemoQuestionId } from "@/lib/duel/demo-questions";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Records a finished duel round into the same quiz_session/quiz_attempt
 * tables Hyphe's own solo quiz writes to (shared database — see the
 * extraction plan). Trimmed from Hyphe's own submitSession: no
 * revalidatePath/updateTag calls, since those target Hyphe's own /quiz
 * route and cache tags, which don't exist in this app.
 */
export async function submitSession(
  theme: string | null,
  answers: { questionId: string; correct: boolean; confidence?: Confidence }[],
) {
  // Une manche jouée sur le pool de démonstration ne laisse rien ici : ses
  // questionId ne correspondent à aucune ligne quiz_question, et la clé
  // étrangère de quiz_attempt les refuse — chaque duel de démo terminait donc
  // sur une erreur. Les enregistrer si elle ne les refusait pas serait pire :
  // ce sont les statistiques de quiz de Hyphe, pas celles d'un bac à sable. Le
  // duel lui-même reste intégralement conservé dans les tables duel_*.
  if (answers.some((a) => isDemoQuestionId(a.questionId))) return null;

  const db = getDb();
  return db.transaction(async (tx) => {
    const score = answers.filter((a) => a.correct).length;
    const session = await tx
      .insert(quizSession)
      .values({ theme, score, total: answers.length })
      .returning()
      .get();
    for (const a of answers) {
      await tx
        .insert(quizAttempt)
        .values({ sessionId: session.id, questionId: a.questionId, correct: a.correct, confidence: a.confidence })
        .run();
    }
    return { id: session.id, score, total: answers.length };
  });
}
