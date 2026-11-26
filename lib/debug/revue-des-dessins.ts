import { inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { enonceNormalise, QUESTIONS_DESSINEES, type QuestionDessinee } from "@/lib/dessins/catalogue";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { DESSIN_DE_LA_QUESTION, dessinDe } from "@/lib/dessins/par-question";
import { DEMO_QUESTIONS } from "@/lib/duel/demo-questions";

/**
 * Debug › Dessins : toutes les questions qui ont un dessin, sur une seule page.
 *
 * Le Corpus les montrait déjà, mais vingt par page, une fiche à déplier et un
 * bouton à cliquer pour chacune : deux cents dessins demandaient deux cents
 * gestes, et le filtre « avec un dessin » ne voyait que les questions reliées
 * par identifiant. Ici, tout ce qui montre un dessin en partie — et ce qui en
 * montrera un dès que sa question entrera dans la base —, d'un seul
 * défilement (Tony, 26 novembre 2026).
 *
 * Trois sources, comme dans `dessinDe` (lib/dessins/par-question.ts) :
 * - les questions de la BASE, reliées par identifiant (lib/dessins/corpus.ts)
 *   ou retrouvées par leur énoncé (les questions écrites pour leur dessin,
 *   une fois importées) ;
 * - les questions du CATALOGUE qui ne sont pas encore dans la base : leur
 *   dessin existe, il attend sa question ;
 * - les questions de DÉMO, jouées par les comptes de démonstration.
 */

/** Ce qu'il faut d'une question de la base pour la montrer. */
export interface QuestionDeLaBase {
  id: string;
  question: string;
  choices: string[] | null;
  answer: string;
  explanation: string | null;
  mnemonic: string | null;
}

export type OrigineDuDessin = "corpus" | "catalogue" | "demo";

export interface FicheDeDessin {
  /** Unique sur la page : l'identifiant de la question, ou le nom du dessin. */
  cle: string;
  dessin: string;
  origine: OrigineDuDessin;
  /** L'identifiant dans la base ; rien pour une question qui n'y est pas encore. */
  id: string | null;
  /** Rien quand la base n'a pas la question que la table nomme : le dessin se montre seul. */
  question: string | null;
  choix: readonly string[];
  bonne: string | null;
  /** « Le savais-tu » : l'explication de la question. */
  info: string | null;
  /** L'astuce ; celles du catalogue gardent leur crochet entre [ ]. */
  astuce: string | null;
  /** Ce qui reste à vérifier avant d'entrer dans la base (catalogue seulement). */
  aVerifier: string | null;
}

export interface RevueDesDessins {
  corpus: FicheDeDessin[];
  /** Combien de questions de la table du corpus la base n'a pas rendues. */
  introuvables: number;
  catalogue: FicheDeDessin[];
  demo: FicheDeDessin[];
}

const deLaBase = (q: QuestionDeLaBase, dessin: string): FicheDeDessin => ({
  cle: q.id,
  dessin,
  origine: "corpus",
  id: q.id,
  question: q.question,
  choix: q.choices ?? [],
  bonne: q.answer,
  info: q.explanation || null,
  astuce: q.mnemonic?.trim() || null,
  aVerifier: null,
});

const duCatalogue = (q: QuestionDessinee): FicheDeDessin => ({
  cle: `catalogue:${q.dessin}:${enonceNormalise(q.question)}`,
  dessin: q.dessin,
  origine: "catalogue",
  id: null,
  question: q.question,
  choix: q.choix,
  bonne: q.bonne,
  info: q.info || null,
  astuce: q.phrase || null,
  aVerifier: q.aVerifier && q.aVerifier !== "rien" ? q.aVerifier : null,
});

/**
 * Les fiches de la revue, à partir de ce que la base a rendu.
 *
 * Une question n'y paraît qu'une fois : celle du catalogue qui est entrée
 * dans la base se montre avec le texte de la base — c'est lui que les
 * joueurs lisent, retouches comprises.
 */
export function revueDesDessins(base: readonly QuestionDeLaBase[]): RevueDesDessins {
  const parId = new Map(base.map((q) => [q.id, q]));

  const corpus: FicheDeDessin[] = [];
  const vues = new Set<string>();
  let introuvables = 0;
  // D'abord la table du corpus, dans son ordre : celui des lots de dessins.
  for (const [id, dessin] of Object.entries(DESSIN_DU_CORPUS)) {
    const q = parId.get(id);
    if (!q) {
      introuvables++;
      corpus.push({ cle: id, dessin, origine: "corpus", id, question: null, choix: [], bonne: null, info: null, astuce: null, aVerifier: null });
      continue;
    }
    corpus.push(deLaBase(q, dessin));
    vues.add(id);
  }
  // Puis les questions de la base retrouvées par leur énoncé.
  for (const q of base) {
    if (vues.has(q.id)) continue;
    const dessin = dessinDe(q.id, q.question);
    if (!dessin) continue;
    corpus.push(deLaBase(q, dessin));
    vues.add(q.id);
  }

  const enoncesDeLaBase = new Set(corpus.filter((f) => f.question).map((f) => enonceNormalise(f.question!)));
  const catalogue = QUESTIONS_DESSINEES.filter((q) => !enoncesDeLaBase.has(enonceNormalise(q.question))).map(duCatalogue);

  const demo = DEMO_QUESTIONS.filter((q) => Object.hasOwn(DESSIN_DE_LA_QUESTION, q.id)).map((q) => ({
    ...deLaBase(q, DESSIN_DE_LA_QUESTION[q.id]),
    origine: "demo" as const,
  }));

  return { corpus, introuvables, catalogue, demo };
}

/**
 * Les questions de la base qui ont un dessin : celles que la table du corpus
 * nomme, et celles dont l'énoncé est celui d'une question du catalogue.
 *
 * Les énoncés se comparent NORMALISÉS, comme en partie (`dessinDe`) : une
 * apostrophe courbe ne doit pas cacher un dessin ici qui se montrerait en
 * jeu. D'où deux requêtes — les énoncés de toute la base, quelques milliers
 * de lignes courtes, puis les fiches complètes des seules dessinées.
 */
export async function chargerLaRevueDesDessins(): Promise<RevueDesDessins> {
  const db = getDb();
  const enonces = await db.select({ id: quizQuestion.id, question: quizQuestion.question }).from(quizQuestion).all();
  const ids = [...new Set([...Object.keys(DESSIN_DU_CORPUS), ...enonces.filter((q) => dessinDe(q.id, q.question)).map((q) => q.id)])];
  const base = await db
    .select({
      id: quizQuestion.id,
      question: quizQuestion.question,
      choices: quizQuestion.choices,
      answer: quizQuestion.answer,
      explanation: quizQuestion.explanation,
      mnemonic: quizQuestion.mnemonic,
    })
    .from(quizQuestion)
    .where(inArray(quizQuestion.id, ids))
    .all();
  return revueDesDessins(base as QuestionDeLaBase[]);
}
