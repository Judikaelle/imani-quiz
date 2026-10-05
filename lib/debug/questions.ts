import { and, eq, inArray, isNull, like, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import { NIVEAUX, type Niveau } from "./retouche-regles";

/**
 * Fouiller le corpus depuis le jeu.
 *
 * C'est la question qu'on se pose le plus souvent — « celle-ci, elle dit quoi
 * exactement ? », « lesquelles restent sans astuce ? » — et pour l'instant
 * elle demandait d'ouvrir une console et d'écrire du SQL. Les mêmes filtres
 * que le travail de vérification : le thème, l'état de la vérification, et ce
 * qui manque encore.
 */
export const STATUTS = ["toutes", "verifiees", "non-verifiees", "signalees", "sans-astuce"] as const;
export type Statut = (typeof STATUTS)[number];

export const STATUT_LABELS: Record<Statut, string> = {
  toutes: "Toutes",
  verifiees: "Vérifiées",
  "non-verifiees": "À vérifier",
  signalees: "Signalées",
  "sans-astuce": "Vérifiées sans astuce",
};

export const PAR_PAGE = 20;

/** Les niveaux qu'on filtre, plus « sans » : ce qui n'en a pas encore reçu. */
export const FILTRES_DE_NIVEAU = [...NIVEAUX, "sans"] as const;
export type FiltreDeNiveau = (typeof FILTRES_DE_NIVEAU)[number];

export interface OptionsDeFouille {
  niveau?: FiltreDeNiveau | null;
  /** Les questions d'un lot de vérification (lib/debug/lots.ts). */
  ids?: readonly string[] | null;
}

export interface QuestionTrouvee {
  id: string;
  mode: "qcm" | "libre";
  question: string;
  answer: string;
  choices: string[] | null;
  explanation: string | null;
  mnemonic: string | null;
  choiceNotes: Record<string, string> | null;
  acceptedAnswers: string[] | null;
  difficulty: Niveau | null;
  variantes: string[] | null;
  factCheck: "unverified" | "verified" | "flagged";
  factCheckNote: string | null;
  documentTitle: string;
  themes: string;
}

function condition(statut: Statut, theme: string | null, texte: string | null, options: OptionsDeFouille): SQL | undefined {
  const morceaux: (SQL | undefined)[] = [];
  if (options.niveau === "sans") morceaux.push(isNull(quizQuestion.difficulty));
  else if (options.niveau) morceaux.push(eq(quizQuestion.difficulty, options.niveau));
  // Un lot vide ne rend rien, plutôt que tout le corpus.
  if (options.ids) morceaux.push(options.ids.length ? inArray(quizQuestion.id, [...options.ids]) : sql`0`);
  if (statut === "verifiees") morceaux.push(eq(quizQuestion.factCheck, "verified"));
  if (statut === "non-verifiees") morceaux.push(eq(quizQuestion.factCheck, "unverified"));
  if (statut === "signalees") morceaux.push(eq(quizQuestion.factCheck, "flagged"));
  if (statut === "sans-astuce") {
    morceaux.push(eq(quizQuestion.factCheck, "verified"));
    morceaux.push(sql`(${quizQuestion.mnemonic} is null or trim(${quizQuestion.mnemonic}) = '')`);
  }
  if (theme) {
    // Sous-requête plutôt qu'une jointure : une question porte plusieurs
    // thèmes, et joindre la dédoublerait dans la liste comme dans le compte.
    morceaux.push(sql`exists (
      select 1 from ${documentType}
      join ${entityType} on ${entityType.id} = ${documentType.typeId}
      where ${documentType.documentId} = ${quizQuestion.documentId} and ${entityType.slug} = ${theme}
    )`);
  }
  if (texte) {
    const motif = `%${texte}%`;
    // L'identifiant aussi, en entier : c'est ce que donne une fiche de
    // signalement, et ce qui mène à une question sans ambiguïté.
    morceaux.push(or(like(quizQuestion.question, motif), like(quizQuestion.answer, motif), eq(quizQuestion.id, texte)));
  }
  return morceaux.length ? and(...morceaux) : undefined;
}

export async function chercherQuestions(
  statut: Statut,
  theme: string | null,
  texte: string | null,
  page: number,
  options: OptionsDeFouille = {},
): Promise<{ total: number; questions: QuestionTrouvee[] }> {
  const db = getDb();
  const ou = condition(statut, theme, texte, options);

  const [compte] = await db
    .select({ n: sql<number>`count(*)` })
    .from(quizQuestion)
    .where(ou)
    .all();

  const questions = await db
    .select({
      id: quizQuestion.id,
      mode: quizQuestion.mode,
      question: quizQuestion.question,
      answer: quizQuestion.answer,
      choices: quizQuestion.choices,
      explanation: quizQuestion.explanation,
      mnemonic: quizQuestion.mnemonic,
      choiceNotes: quizQuestion.choiceNotes,
      acceptedAnswers: quizQuestion.acceptedAnswers,
      difficulty: quizQuestion.difficulty,
      variantes: quizQuestion.variantes,
      factCheck: quizQuestion.factCheck,
      factCheckNote: quizQuestion.factCheckNote,
      documentTitle: document.title,
      themes: sql<string>`(
        select group_concat(distinct ${entityType.slug})
        from ${documentType}
        join ${entityType} on ${entityType.id} = ${documentType.typeId}
        where ${documentType.documentId} = ${quizQuestion.documentId}
      )`,
    })
    .from(quizQuestion)
    .innerJoin(document, eq(document.id, quizQuestion.documentId))
    .where(ou)
    .orderBy(quizQuestion.question)
    .limit(PAR_PAGE)
    .offset(Math.max(0, page - 1) * PAR_PAGE)
    .all();

  return { total: compte?.n ?? 0, questions: questions as QuestionTrouvee[] };
}

/** Le nombre de pages, au moins une même quand rien ne correspond. */
export function nombreDePages(total: number): number {
  return Math.max(1, Math.ceil(total / PAR_PAGE));
}
