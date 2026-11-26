import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { LOTS_D_ASTUCES } from "@/lib/corpus/astuces";
import { LONGUEUR_MAX_ASTUCE } from "@/lib/corpus/lots";
import { dessinDe } from "@/lib/dessins/par-question";
import { CULTURE_GENERALE } from "./questions";
import { EN_TETE_A_LA_MAIN } from "./retouche-regles";

/**
 * Où en est le corpus : ce qui est traité, ce qui reste (Tony, 26 novembre
 * 2026).
 *
 * Une question du jeu passe par quatre étapes, chacune décidée ailleurs :
 * - son ASTUCE, dans la base — ou la décision, prise dans un lot d'astuces
 *   (lib/corpus/astuces/), qu'aucune ne s'y prête ;
 * - son INFORMATION, l'explication de la base ;
 * - son DESSIN, dans lib/dessins/ — attendu seulement quand un lot l'a jugé
 *   « utile » : ailleurs, l'étape ne s'applique pas ;
 * - son TEST, la vérification à la main dans Debug › Corpus. À la main
 *   SEULEMENT, décidé par Tony le 26 novembre 2026 : un lot sourcé ou une
 *   génération Wikidata vérifie un fait, pas une question jouée et relue
 *   par l'un de nous — ce que « testée » veut dire.
 *
 * Les chiffres du Corpus disaient « avec astuce », « avec explication », mais
 * ni combien il en reste, ni lesquelles, ni rien des dessins.
 */
export const ETAPES = ["astuce", "information", "dessin", "test"] as const;
export type Etape = (typeof ETAPES)[number];

export const ETAPE_LABELS: Record<Etape, string> = {
  astuce: "Astuce",
  information: "Information",
  dessin: "Dessin",
  test: "Testée à la main",
};

/** Où en est une question pour une étape. `sans-objet` : rien n'est attendu d'elle. */
export type EtatDEtape = "faite" | "a-faire" | "sans-objet";

/** Ce qu'il faut savoir d'une question pour la situer. */
export interface QuestionASituer {
  id: string;
  question: string;
  mnemonic: string | null;
  aUneInformation: boolean;
  testee: boolean;
}

/** Ce que les lots d'astuces ont décidé. */
export interface DecisionsDesLots {
  /** Les questions pour qui un lot a jugé qu'aucune astuce ne s'y prête. */
  sansAstuce: ReadonlySet<string>;
  /** Celles qu'un dessin expliquerait, selon un lot. */
  dessinUtile: ReadonlySet<string>;
}

export function decisionsDesLots(lots = LOTS_D_ASTUCES): DecisionsDesLots {
  const entrees = lots.flatMap((l) => l.entrees);
  return {
    sansAstuce: new Set(entrees.filter((e) => !e.astuce?.trim()).map((e) => e.id)),
    dessinUtile: new Set(entrees.filter((e) => e.dessin === "utile").map((e) => e.id)),
  };
}

export function etapesDe(q: QuestionASituer, decisions: DecisionsDesLots): Record<Etape, EtatDEtape> {
  const astuce = q.mnemonic?.trim() ?? "";
  return {
    // Une astuce trop longue n'a pas le temps d'être lue : elle reste à reprendre.
    astuce: (astuce && astuce.length <= LONGUEUR_MAX_ASTUCE) || (!astuce && decisions.sansAstuce.has(q.id)) ? "faite" : "a-faire",
    information: q.aUneInformation ? "faite" : "a-faire",
    dessin: dessinDe(q.id, q.question) ? "faite" : decisions.dessinUtile.has(q.id) ? "a-faire" : "sans-objet",
    test: q.testee ? "faite" : "a-faire",
  };
}

export interface Avancee {
  faites: number;
  /** Celles qui attendent l'étape — celles qu'on est venu chercher. */
  restantes: string[];
}

export interface Progression {
  /** Toutes les questions situées. */
  questions: number;
  /** Celles à qui plus rien ne manque, à aucune étape. */
  completes: number;
  etapes: Record<Etape, Avancee>;
}

export function progression(questions: readonly QuestionASituer[], decisions: DecisionsDesLots): Progression {
  const etapes = Object.fromEntries(ETAPES.map((e) => [e, { faites: 0, restantes: [] as string[] }])) as Record<Etape, Avancee>;
  let completes = 0;
  for (const q of questions) {
    const sesEtapes = etapesDe(q, decisions);
    let complete = true;
    for (const e of ETAPES) {
      if (sesEtapes[e] === "faite") etapes[e].faites++;
      else if (sesEtapes[e] === "a-faire") {
        etapes[e].restantes.push(q.id);
        complete = false;
      }
    }
    if (complete) completes++;
  }
  return { questions: questions.length, completes, etapes };
}

/** L'étape que l'adresse demande de lister (`?reste=astuce`), ou rien. */
export function resteDemande(param: string | undefined): Etape | null {
  return ETAPES.includes(param as Etape) ? (param as Etape) : null;
}

/**
 * La progression de la culture générale, celle que le jeu tire. Une requête
 * sur toutes ses questions : quelques milliers de lignes courtes — l'énoncé
 * pour retrouver un dessin, l'astuce pour sa longueur, et deux booléens.
 */
export async function chargerLaProgression(): Promise<Progression> {
  const lignes = await getDb()
    .select({
      id: quizQuestion.id,
      question: quizQuestion.question,
      mnemonic: quizQuestion.mnemonic,
      aUneInformation: sql<number>`(${quizQuestion.explanation} is not null and trim(${quizQuestion.explanation}) <> '')`,
      testee: sql<number>`(${quizQuestion.factCheckNote} like ${`${EN_TETE_A_LA_MAIN}%`})`,
    })
    .from(quizQuestion)
    .where(CULTURE_GENERALE)
    .all();
  return progression(
    lignes.map((l) => ({ ...l, aUneInformation: Boolean(l.aUneInformation), testee: Boolean(l.testee) })),
    decisionsDesLots(),
  );
}
