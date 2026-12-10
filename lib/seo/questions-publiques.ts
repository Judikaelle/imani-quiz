import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { questionTraduction, quizQuestion } from "@/lib/db/schema";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import type { Langue } from "@/lib/i18n/langues";
import { cheminDeLaQuestion, QUESTIONS_DESSINEES } from "@/lib/seo/questions";

/** Une question telle que la montre sa page publique, dans une langue. */
export interface QuestionPublique {
  id: string;
  chemin: string;
  question: string;
  /** La bonne d'abord, comme dans la base. */
  choices: string[];
  answer: string;
  choiceNotes: Record<string, string> | null;
  explanation: string | null;
  mnemonic: string | null;
  dessin: string;
}

/**
 * Les questions publiques d'une langue, lues dans la base de questions.
 *
 * N'en sort que ce qui tiendrait dans une partie : un QCM à quatre
 * propositions, vérifié, expliqué — et, en anglais, traduit (pas « à
 * adapter »). Une question qui cesse de l'être perd sa page au tour suivant.
 *
 * shortcut: une lecture de la base par page vue, sans cache ; en ajouter un
 * si les robots ou les visites font monter la facture de Turso.
 */
export async function questionsPubliques(langue: Langue, ids: readonly string[] = QUESTIONS_DESSINEES): Promise<QuestionPublique[]> {
  const voulues = ids.filter((id) => Object.hasOwn(DESSIN_DU_CORPUS, id));
  if (voulues.length === 0) return [];
  const db = getDb();
  const rows = await db
    .select({
      id: quizQuestion.id,
      question: quizQuestion.question,
      choices: quizQuestion.choices,
      answer: quizQuestion.answer,
      choiceNotes: quizQuestion.choiceNotes,
      explanation: quizQuestion.explanation,
      mnemonic: quizQuestion.mnemonic,
    })
    .from(quizQuestion)
    .where(and(inArray(quizQuestion.id, voulues), eq(quizQuestion.factCheck, "verified"), eq(quizQuestion.mode, "qcm")))
    .all();

  let lues = rows;
  if (langue !== "fr") {
    const traductions = await db
      .select()
      .from(questionTraduction)
      .where(and(eq(questionTraduction.langue, langue), eq(questionTraduction.statut, "traduite"), inArray(questionTraduction.questionId, voulues)))
      .all();
    const parId = new Map(traductions.map((t) => [t.questionId, t]));
    lues = rows.flatMap((r) => {
      const t = parId.get(r.id);
      if (!t) return [];
      return [{ ...r, question: t.question, choices: t.choices ?? r.choices, answer: t.answer, choiceNotes: t.choiceNotes, explanation: t.explanation, mnemonic: t.mnemonic }];
    });
  }

  return lues
    .filter((r) => r.choices?.length === 4 && !!r.explanation?.trim())
    .map((r) => ({ ...r, choices: r.choices!, chemin: cheminDeLaQuestion(r.question, r.id), dessin: DESSIN_DU_CORPUS[r.id] }))
    .sort((a, b) => a.question.localeCompare(b.question, langue));
}

/** Une question publique, ou null si elle n'en est pas une dans cette langue. */
export async function questionPublique(id: string, langue: Langue): Promise<QuestionPublique | null> {
  return (await questionsPubliques(langue, [id]))[0] ?? null;
}
