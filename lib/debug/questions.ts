import { and, eq, inArray, isNotNull, isNull, like, ne, not, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import { LOTS } from "./lots";
import { EN_TETE_A_LA_MAIN, NIVEAUX, type Niveau } from "./retouche-regles";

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

/**
 * Les niveaux qu'on filtre, encadrés de « avec » — tout ce qui en a reçu un,
 * d'un seul filtre plutôt que trois — et de « sans », ce qui n'en a pas encore.
 */
export const FILTRES_DE_NIVEAU = ["avec", ...NIVEAUX, "sans"] as const;
export type FiltreDeNiveau = (typeof FILTRES_DE_NIVEAU)[number];

/**
 * D'où vient une vérification.
 *
 * Toutes ne se valent pas, et le chiffre « vérifiées » les mêlait :
 * - `main` — vérifiées par un humain, Pierre ou Tony, dans Debug › Corpus :
 *   leur note commence par « Vérifiée à la main » (lib/debug/retouche.ts) ;
 * - `lots` — reprises par lots, sur pièces (lib/debug/lots.ts) ;
 * - `wikidata` — questions générées depuis Wikidata, la réponse lue telle
 *   quelle dans l'entité, et marquées vérifiées à leur création ;
 * - `autre` — vérifiées ou signalées par une autre passe, dont la relecture
 *   automatique de Hyphe qui signale une réponse absente de son article.
 */
export const ORIGINES = ["main", "lots", "wikidata", "autre"] as const;
export type Origine = (typeof ORIGINES)[number];

export const ORIGINE_LABELS: Record<Origine, string> = {
  main: "Vérifiées à la main",
  lots: "Lots de vérification",
  wikidata: "Générées depuis Wikidata",
  autre: "Autres passes",
};

/** Ce que la passe Wikidata écrit en tête de sa note, et qui la reconnaît. */
const NOTE_WIKIDATA = "Générée depuis l'entité Wikidata%";

/** Ce qu'une vérification à la main écrit en tête de sa note (retouche-regles.ts). */
const NOTE_A_LA_MAIN = `${EN_TETE_A_LA_MAIN}%`;

/**
 * La culture générale : les types `cg-*`, seul corpus que le jeu tire.
 *
 * La base de Hyphe porte aussi les questions de ses fiches — 768 le 5 octobre
 * 2026 —, qu'aucune partie ne joue : Multijoueur, Royale et Entraînement ne
 * proposent que les thèmes `cg-*`. Le debug les comptait pourtant, et prêtait
 * au jeu des thèmes qu'il n'a pas (« concept », « mot-anglais »…).
 */
export const CULTURE_GENERALE = sql`exists (
  select 1 from ${documentType}
  join ${entityType} on ${entityType.id} = ${documentType.typeId}
  where ${documentType.documentId} = ${quizQuestion.documentId} and ${entityType.slug} like 'cg-%'
)`;

/** Toutes les questions des lots, pour reconnaître ce qui a été repris à la main. */
const IDS_DES_LOTS: readonly string[] = LOTS.flatMap((l) => l.questions);

export interface OptionsDeFouille {
  niveau?: FiltreDeNiveau | null;
  /** Les questions d'un lot de vérification (lib/debug/lots.ts). */
  ids?: readonly string[] | null;
  /** Les questions restées pas sûres après vérification (lib/debug/doutes.ts). */
  doutes?: readonly string[] | null;
  /** Les questions du corpus qui ont un dessin (lib/dessins/corpus.ts). */
  dessinees?: readonly string[] | null;
  /** Celles à qui il manque une étape (lib/debug/progression.ts). */
  restantes?: readonly string[] | null;
  origine?: Origine | null;
  /** Les questions des lots, toutes ; celles de lib/debug/lots.ts par défaut. */
  lotsConnus?: readonly string[];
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

/** Une question des lots, générée depuis Wikidata, ou vérifiée — ou signalée — autrement. */
function conditionDOrigine(origine: Origine, lots: readonly string[]): SQL | undefined {
  const dansUnLot = lots.length ? inArray(quizQuestion.id, [...lots]) : sql`0`;
  const deWikidata = like(quizQuestion.factCheckNote, NOTE_WIKIDATA);
  const aLaMain = like(quizQuestion.factCheckNote, NOTE_A_LA_MAIN);
  if (origine === "main") return aLaMain;
  if (origine === "lots") return dansUnLot;
  if (origine === "wikidata") return deWikidata;
  // Une note vide n'est ni de Wikidata ni d'une main : `not like` sur NULL ne
  // rendrait rien.
  return and(
    ne(quizQuestion.factCheck, "unverified"),
    not(dansUnLot),
    or(isNull(quizQuestion.factCheckNote), and(not(deWikidata), not(aLaMain))),
  );
}

function condition(statut: Statut, theme: string | null, texte: string | null, options: OptionsDeFouille): SQL | undefined {
  const morceaux: (SQL | undefined)[] = [CULTURE_GENERALE];
  if (options.niveau === "sans") morceaux.push(isNull(quizQuestion.difficulty));
  else if (options.niveau === "avec") morceaux.push(isNotNull(quizQuestion.difficulty));
  else if (options.niveau) morceaux.push(eq(quizQuestion.difficulty, options.niveau));
  if (options.origine) morceaux.push(conditionDOrigine(options.origine, options.lotsConnus ?? IDS_DES_LOTS));
  // Un lot vide ne rend rien, plutôt que tout le corpus.
  if (options.ids) morceaux.push(options.ids.length ? inArray(quizQuestion.id, [...options.ids]) : sql`0`);
  // De même pour les doutes ; avec un lot, les deux se croisent.
  if (options.doutes) morceaux.push(options.doutes.length ? inArray(quizQuestion.id, [...options.doutes]) : sql`0`);
  // Et pour les dessins, qui se croisent avec le reste.
  if (options.dessinees) morceaux.push(options.dessinees.length ? inArray(quizQuestion.id, [...options.dessinees]) : sql`0`);
  // Et pour ce qui reste à traiter : rien ne reste, rien ne s'affiche.
  if (options.restantes) morceaux.push(options.restantes.length ? inArray(quizQuestion.id, [...options.restantes]) : sql`0`);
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
