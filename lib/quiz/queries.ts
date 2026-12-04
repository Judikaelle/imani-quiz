import { desc, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { getDb, type DrizzleDb } from "@/lib/db/client";
import { document, documentType, entityType, questionTraduction, quizQuestion } from "@/lib/db/schema";
import { corpusEnCache, mettreLeCorpusEnCache, mettreLesThemesEnCache, themesEnCache } from "@/lib/quiz/cache-corpus";
import { melange } from "@/lib/quiz/melange";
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
  /**
   * Le statut de vérification de Hyphe. Une question `flagged` garde son
   * « Le savais-tu ? » pour elle à la fin de la trappe (`motDeLaFin`).
   * Facultatif : les questions de démonstration n'en ont pas.
   */
  factCheck?: string | null;
  documentId: string;
  documentTitle: string;
  documentSlug: string;
}

/** Ce qu'il faut d'une question pour la tirer : rien de ce qu'elle raconte. */
export interface QuestionDuTirage {
  id: string;
  mode: "qcm" | "libre";
  types: Set<string>;
  /**
   * Les langues où elle est traduite et jouable (statut « traduite »). Le
   * français n'y figure pas : toute question l'est en français. Une question
   * « à adapter » n'y est pas — elle reste hors des parties dans cette langue.
   */
  langues: Set<string>;
}

const lireLeCorpus = cache(async (db: DrizzleDb): Promise<QuestionDuTirage[]> => {
  const rows = await db
    .select({
      id: quizQuestion.id,
      mode: quizQuestion.mode,
      typeSlug: entityType.slug,
    })
    .from(quizQuestion)
    .innerJoin(document, eq(document.id, quizQuestion.documentId))
    .leftJoin(documentType, eq(documentType.documentId, document.id))
    .leftJoin(entityType, eq(entityType.id, documentType.typeId))
    .all();

  const byId = new Map<string, QuestionDuTirage>();
  for (const r of rows) {
    const existing = byId.get(r.id);
    if (existing) {
      if (r.typeSlug) existing.types.add(r.typeSlug);
    } else {
      byId.set(r.id, { id: r.id, mode: r.mode, types: new Set(r.typeSlug ? [r.typeSlug] : []), langues: new Set() });
    }
  }
  // Une requête à part plutôt qu'une jointure de plus : la jointure des types
  // répète déjà les lignes, une seconde les multiplierait.
  const traduites = await db
    .select({ id: questionTraduction.questionId, langue: questionTraduction.langue })
    .from(questionTraduction)
    .where(eq(questionTraduction.statut, "traduite"))
    .all();
  for (const t of traduites) byId.get(t.id)?.langues.add(t.langue);
  return [...byId.values()];
});

/**
 * Tout le corpus, réduit à ce qui sert à choisir : l'identifiant, le mode, et
 * les types du document (un document peut en porter plusieurs, d'où la
 * jointure qui répète les lignes — recollées ici en une entrée par question).
 *
 * Trois colonnes, et pas treize. La requête ramenait l'énoncé, les
 * propositions, l'explication, l'illustration et l'astuce de chaque question
 * du corpus — soit quelques milliers de lignes de texte traversant le réseau
 * jusqu'à Turso — pour que ses deux appelants n'en lisent que le mode, les
 * types, puis l'identifiant des tirées. Le texte des questions retenues est
 * relu juste après par getQuestionsByIds, qui a son cache pour ça.
 *
 * Deux caches empilés, et ils ne font pas le même travail : celui de React
 * dédouble les appels d'UNE requête (le tirage et le choix des thèmes passent
 * tous deux par ici), celui de cache-corpus.ts couvre la rafale de requêtes
 * d'une même charnière de Battle Royale. Sans le second, cinquante arbitres
 * relisent cinquante fois le même contenu figé.
 *
 * **`db` n'est plus consulté quand le cache est chaud.** Il n'y a qu'une base
 * de contenu, et les deux appelants passent `getDb()` : le cas ne se présente
 * pas. Le jour où un outil lirait deux bases dans un même processus, c'est
 * `viderLeCorpus()` entre les deux — ou une clé par base.
 */
export async function collectQuestionIdsWithTypes(db: DrizzleDb): Promise<QuestionDuTirage[]> {
  const enCache = corpusEnCache();
  if (enCache) return enCache;
  const corpus = await lireLeCorpus(db);
  mettreLeCorpusEnCache(corpus);
  return corpus;
}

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

/**
 * Réexporté sous son ancien nom : cinq fichiers l'appellent ainsi.
 *
 * Une fonction et non un alias : un alias perd l'inférence du paramètre
 * générique là où l'appelant compte dessus, et le typage des cinq remontait
 * alors à `any` sans que rien ne le dise.
 */
export function shuffled<T>(items: readonly T[]): T[] {
  return melange(items);
}

export interface ThemeWithCount {
  slug: string;
  name: string;
  count: number;
}

/**
 * Themes (entity types) that have at least one quiz question, most questions
 * first — feeds the theme pickers.
 *
 * En mémoire de processus une minute, comme le corpus : voir
 * lib/quiz/cache-corpus.ts.
 */
export async function listQuizThemes(): Promise<ThemeWithCount[]> {
  const enCache = themesEnCache();
  if (enCache) return enCache;
  const themes = await lireLesThemes();
  mettreLesThemesEnCache(themes);
  return themes;
}

async function lireLesThemes(): Promise<ThemeWithCount[]> {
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
