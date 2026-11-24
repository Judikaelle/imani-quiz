import { CLE_DES_QUESTIONS_DE_DEMO, questionDessineeDe, TOUS_LES_DESSINS } from "@/lib/dessins/catalogue";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import type { NomDeDessin } from "@/lib/dessins/dessins";
import { minuter, planche, type Planche } from "@/lib/dessins/planche";

/**
 * Quelle question montre quel dessin dans son mot de la fin.
 *
 * UNE TABLE LOCALE, PROVISOIRE (Tony, 21 octobre 2026). Le bon endroit serait
 * un champ de la question, mais la base de contenu est celle de Hyphe, à
 * Pierre, et Tricky Quiz n'y écrit pas. Une question de Hyphe s'ajoute ici
 * par son identifiant — celui que montre Debug › Corpus.
 *
 * Le dessin illustre le premier message de la bulle — l'information, ou
 * l'astuce quand elle est seule : une question n'a son dessin que si ce
 * qu'elle dit et ce qu'il montre sont la même chose.
 */
export const DESSIN_DE_LA_QUESTION: Readonly<Record<string, NomDeDessin>> = {
  "demo-1": "canberra",
  "demo-2": "hexagone",
  "demo-4": "pacifique",
  "demo-5": "marches",
  "demo-6": "aurore",
  "demo-7": "foot",
  "demo-9": "mars",
  "demo-13": "italie",
  "demo-14": "dents",
  "demo-15": "vatican",
  "demo-17": "pieces",
  "demo-18": "os",
  "demo-19": "soleil",
  "demo-21": "arbre",
  "demo-25": "barometre",
  "demo-28": "sahara",
  "demo-30": "echiquier",
};

/**
 * Le dessin d'une question : par son identifiant pour les questions de démo
 * et celles du corpus (lib/dessins/corpus.ts), sinon par son ÉNONCÉ pour les
 * cent questions écrites pour leur dessin (lib/dessins/catalogue.ts) — elles
 * n'ont pas encore d'identifiant dans la base, et leur dessin se montrera dès
 * qu'elles y seront.
 */
export function dessinDe(questionId: string, enonce?: string | null): string | null {
  if (Object.hasOwn(DESSIN_DE_LA_QUESTION, questionId)) return DESSIN_DE_LA_QUESTION[questionId];
  if (Object.hasOwn(DESSIN_DU_CORPUS, questionId)) return DESSIN_DU_CORPUS[questionId];
  return questionDessineeDe(enonce)?.dessin ?? null;
}

/** Ce que l'étiquette de l'astuce montre en grand, quand on le sait : « HEXA = 6 ». */
export function cleDe(questionId: string, enonce?: string | null): readonly string[] | null {
  if (Object.hasOwn(CLE_DES_QUESTIONS_DE_DEMO, questionId)) return CLE_DES_QUESTIONS_DE_DEMO[questionId];
  return questionDessineeDe(enonce)?.cle ?? null;
}

/**
 * Un dessin, semé et minuté. Sa graine est son nom, comme dans la maquette :
 * il est le même sur tous les écrans, et le même que celui que Tony a vu.
 * `fin` est l'instant, en secondes, où son dernier point a éclos.
 */
export function plancheDe(nom: string): Planche & { fin: number } {
  const { P, ...pl } = planche(nom);
  TOUS_LES_DESSINS[nom](P);
  return { ...pl, ...minuter(pl) };
}

const durees = new Map<string, number>();

/**
 * Combien de temps un dessin met à se révéler, en millisecondes : du premier
 * point au dernier éclos. Gardée une fois calculée — le plan de la trappe se
 * refait à chaque remesure de l'écran, et l'échiquier sème six mille points.
 */
export function dureeDuDessin(nom: string): number {
  let d = durees.get(nom);
  if (d === undefined) {
    d = plancheDe(nom).fin * 1_000;
    durees.set(nom, d);
  }
  return d;
}
