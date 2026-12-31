import { en } from "./en";
import { es } from "./es";
import { type Dictionnaire, fr } from "./fr";
import type { Langue } from "./langues";
import type { Traduction } from "./types";

type Arbre = { [cle: string]: unknown };

/**
 * Une branche : un objet qui n'est pas un tableau. Un tableau est une feuille
 * — les propositions d'une question du tuto, les taquineries de la trappe —,
 * qu'une langue remplace en entier ; fondu clé à clé, il devenait un objet
 * `{0:…,1:…}`, et l'écran qui l'attendait plantait.
 */
const estArbre = (x: unknown): x is Arbre => typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Les branches rangées par clé libre (un slug de la base) : le français les
 * laisse vides, et chaque langue y porte ce qu'elle veut. Ni orphelines ni
 * manquantes — il n'y a pas de liste fermée à comparer.
 */
const BRANCHES_LIBRES = ["matieres"];

/** Fusion profonde : une feuille absente de `t` garde celle de `ref`. */
export function fusionner(ref: Dictionnaire, t: Traduction): Dictionnaire {
  // Une branche libre l'est à la racine seulement : une clé `matieres` plus bas
  // est une feuille ordinaire (elle était écrasée en objet de lettres).
  const fondre = (r: Arbre, tr: Arbre, racine: boolean): Arbre => {
    const sortie: Arbre = {};
    for (const cle of Object.keys(r)) {
      const v = r[cle];
      const w = tr[cle];
      if (racine && BRANCHES_LIBRES.includes(cle)) sortie[cle] = { ...(v as Arbre), ...(estArbre(w) ? w : {}) };
      else sortie[cle] = estArbre(v) ? fondre(v, estArbre(w) ? w : {}, false) : w === undefined ? v : w;
    }
    return sortie;
  };
  return fondre(ref as Arbre, t as Arbre, true) as Dictionnaire;
}

/** Les traductions inscrites ; le français, qui est la référence, n'y figure pas. */
const traductions: Partial<Record<Langue, Traduction>> = { en, es };

/** Une langue sans traduction inscrite rend le français. */
export function dictionnaireAvec(langue: Langue, table: Partial<Record<Langue, Traduction>>): Dictionnaire {
  const t = table[langue];
  return t ? fusionner(fr, t) : fr;
}

const memoire = new Map<Langue, Dictionnaire>();

export function dictionnaire(langue: Langue): Dictionnaire {
  let d = memoire.get(langue);
  if (!d) {
    d = dictionnaireAvec(langue, traductions);
    memoire.set(langue, d);
  }
  return d;
}

/** Les chemins pointés des feuilles d'un arbre (une fonction est une feuille). */
function feuilles(arbre: Arbre, prefixe = ""): string[] {
  return Object.keys(arbre).flatMap((cle) => {
    const v = arbre[cle];
    const chemin = prefixe ? `${prefixe}.${cle}` : cle;
    return estArbre(v) && typeof v !== "function" ? feuilles(v, chemin) : [chemin];
  });
}

/** Ce que le français a et que `t` n'a pas : rendu en français, à traduire. */
export function feuillesManquantes(t: Traduction): string[] {
  const presentes = new Set(feuilles(t as Arbre));
  return feuilles(fr as Arbre).filter((c) => !presentes.has(c));
}

/** Ce que `t` a et que le français n'a pas : une clé qui ne sert à rien. */
export function feuillesOrphelines(t: Traduction): string[] {
  const connues = new Set(feuilles(fr as Arbre));
  return feuilles(t as Arbre).filter(
    (c) => !connues.has(c) && !BRANCHES_LIBRES.some((b) => c.startsWith(`${b}.`)),
  );
}
