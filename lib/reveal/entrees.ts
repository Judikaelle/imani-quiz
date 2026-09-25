/**
 * Les entrées qu'un bloc du projecteur peut choisir.
 *
 * Chaque bloc arrivait d'une seule façon, écrite dans son composant : le rideau
 * pour l'énoncé, la chute pour le décompte, rien du tout pour le tableau. Le
 * Banc en propose maintenant un catalogue, bloc par bloc.
 *
 * Ces animations-ci sont écrites avec les propriétés `translate`, `scale` et
 * `rotate`, jamais avec `transform` — et c'est ce qui permet de les poser sur
 * N'IMPORTE QUEL bloc. Le placement réglé au Banc passe, lui, par `transform` :
 * une animation qui animerait la même propriété le lui prendrait des mains, et
 * `both` le figerait pour de bon (voir `.duel-drop` dans app/globals.css). Les
 * propriétés individuelles, elles, se cumulent avec lui.
 *
 * Les macarons n'y sont pas : chacun choisit déjà la sienne, un par un. Ils
 * profitent tout de même du catalogue, qui s'ajoute à leur liste.
 */
export interface Entree {
  id: string;
  /** Comme le Banc la nomme. */
  nom: string;
  /** Ce qu'on voit, en une phrase. */
  quoi: string;
}

export const ENTREES = [
  { id: "pose", nom: "posé", quoi: "Il arrive un peu grand et penché, et se plaque à sa place — comme un sticker pressé du pouce." },
  { id: "fondu", nom: "fondu", quoi: "Il apparaît sur place, sans bouger." },
  { id: "montee", nom: "montée", quoi: "Il monte de quelques centimètres en apparaissant." },
  { id: "chute", nom: "chute", quoi: "Il tombe d'en haut et rebondit une fois en touchant." },
  { id: "gauche", nom: "par la gauche", quoi: "Il glisse depuis la gauche." },
  { id: "droite", nom: "par la droite", quoi: "Il glisse depuis la droite." },
  { id: "zoom", nom: "zoom", quoi: "Il grandit depuis un point." },
  { id: "tampon", nom: "coup de tampon", quoi: "Il s'écrase de très haut, penché, comme un tampon." },
  { id: "tourbillon", nom: "tourbillon", quoi: "Il arrive en tournant sur lui-même." },
  { id: "bascule", nom: "bascule", quoi: "Il pivote vers l'avant, comme une carte qu'on retourne." },
  { id: "elastique", nom: "élastique", quoi: "Il s'écrase puis s'étire avant de trouver sa forme." },
  { id: "flou", nom: "mise au point", quoi: "Il sort du flou, comme un objectif qui fait le point." },
  { id: "secousse", nom: "secousse", quoi: "Il apparaît en tremblant, comme sous un choc." },
] as const satisfies readonly Entree[];

export type IdEntree = (typeof ENTREES)[number]["id"];

/** « » veut dire : l'entrée d'origine du bloc, celle que son composant écrit. */
export type ChoixDEntree = IdEntree | "";

const IDS = new Set<string>(ENTREES.map((e) => e.id));

export function estUneEntree(valeur: unknown): valeur is IdEntree {
  return typeof valeur === "string" && IDS.has(valeur);
}

/**
 * Les entrées sorties du catalogue, et celle qui les remplace.
 *
 * Un profil enregistré avant leur départ ne doit pas retomber en silence sur
 * l'entrée d'origine du bloc : il reçoit celle qui a pris leur place.
 */
const REMPLACEES: Record<string, IdEntree> = { rebond: "pose" };

/** Une entrée relue d'un profil : connue, remplacée, ou rien. */
export function entreeRelue(valeur: unknown): IdEntree | null {
  if (estUneEntree(valeur)) return valeur;
  return typeof valeur === "string" ? (REMPLACEES[valeur] ?? null) : null;
}

/** La classe CSS d'une entrée — vide pour l'entrée d'origine. */
export function classeDEntree(choix: ChoixDEntree | undefined): string {
  return choix ? `duel-entree-${choix}` : "";
}

/** Toutes les classes du catalogue, pour qui propose une liste — les macarons. */
export const CLASSES_DENTREE: readonly string[] = ENTREES.map((e) => classeDEntree(e.id));
