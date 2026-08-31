import { desc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb, type DrizzleDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import { slugsDeMatieres } from "@/lib/quiz/matieres";

// Reduced from Hyphe's own lib/quiz/queries.ts to just what the Duel feature
// needs — see the plan's extraction notes. Kept in sync by hand since the
// two repos share a database but not a package.

export interface SessionQuestion {
  id: string;
  mode: "qcm" | "libre";
  question: string;
  choices: string[] | null;
  answer: string;
  acceptedAnswers: string[] | null;
  explanation: string | null;
  image: string | null;
  mnemonic: string | null;
  choiceNotes: Record<string, string> | null;
  documentId: string;
  documentTitle: string;
  documentSlug: string;
}

export interface QuestionWithTypes extends SessionQuestion {
  types: Set<string>;
}

/**
 * Every question, joined with its document's type slugs (a document can
 * carry several, so the join repeats rows — collapsed here to one entry per
 * question). `cache()`-wrapped for React's per-request dedup, same reasoning
 * as Hyphe's own copy of this function.
 */
export const collectQuestionsWithTypes = cache(async (db: DrizzleDb): Promise<QuestionWithTypes[]> => {
  const rows = await db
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
      typeSlug: entityType.slug,
    })
    .from(quizQuestion)
    .innerJoin(document, eq(document.id, quizQuestion.documentId))
    .leftJoin(documentType, eq(documentType.documentId, document.id))
    .leftJoin(entityType, eq(entityType.id, documentType.typeId))
    .all();

  const byId = new Map<string, QuestionWithTypes>();
  for (const r of rows) {
    const existing = byId.get(r.id);
    if (existing) {
      if (r.typeSlug) existing.types.add(r.typeSlug);
    } else {
      byId.set(r.id, {
        id: r.id,
        mode: r.mode,
        question: r.question,
        choices: r.choices,
        answer: r.answer,
        acceptedAnswers: r.acceptedAnswers,
        explanation: r.explanation,
        image: r.image,
        mnemonic: r.mnemonic,
        choiceNotes: r.choiceNotes,
        documentId: r.documentId,
        documentTitle: r.documentTitle,
        documentSlug: r.documentSlug,
        types: new Set(r.typeSlug ? [r.typeSlug] : []),
      });
    }
  }
  return [...byId.values()];
});

/** A theme is a type slug, or the "culture-generale"/"base-de-connaissance" aggregates — same convention as Hyphe's quiz. */
export function matchesTheme(types: Set<string> | string[], theme: string | undefined): boolean {
  if (!theme) return true;
  const list = Array.isArray(types) ? types : [...types];
  // Plusieurs matières sont possibles depuis qu'on les choisit à la case : la
  // question convient si elle relève de l'une d'elles. Une valeur à un seul
  // thème passe par le même chemin sans rien changer.
  const voulus = slugsDeMatieres(theme);
  return voulus.some((voulu) => {
    if (voulu === "culture-generale") return list.some((t) => t.startsWith("cg-"));
    if (voulu === "base-de-connaissance") return list.some((t) => !t.startsWith("cg-"));
    return list.includes(voulu);
  });
}

export function shuffled<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface ThemeWithCount {
  slug: string;
  name: string;
  count: number;
}

/** Themes (entity types) that have at least one quiz question, most questions first — feeds the duel's theme picker. */
export async function listQuizThemes(): Promise<ThemeWithCount[]> {
  const db = getDb();
  return db
    .select({ slug: entityType.slug, name: entityType.name, count: sql<number>`count(distinct ${quizQuestion.id})`.as("count") })
    .from(quizQuestion)
    .innerJoin(document, eq(document.id, quizQuestion.documentId))
    .innerJoin(documentType, eq(documentType.documentId, document.id))
    .innerJoin(entityType, eq(entityType.id, documentType.typeId))
    .groupBy(entityType.id)
    .orderBy(desc(sql`count(distinct ${quizQuestion.id})`))
    .all();
}
