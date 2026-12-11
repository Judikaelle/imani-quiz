/**
 * Les sections du mode debug, et les adresses qui y menaient avant.
 *
 * Le 4 décembre 2026, Pierre a fait le tri : « Éprouver » est parti (les
 * pièces du reveal du duel et le barème ne servaient plus), et « Système »
 * s'est fondu dans « Surveillance », qui s'ouvre en arrivant — la première
 * question en ouvrant le debug est « est-ce que tout va bien ? ». Ce qui
 * restait de Système et sert encore — le brouilleur de réseau, le diagnostic
 * de manette — est rangé dans « Outils », avec un autocollant à décoller.
 *
 * Les anciens identifiants continuent de mener quelque part. Ils vivaient dans
 * l'adresse — c'était le but : une vue du debug se partage d'un lien et se
 * garde en marque-page — donc les casser reviendrait à casser des liens qu'on
 * s'est donnés entre nous.
 */
export const ONGLETS = [
  /** Le site tient-il, qui joue, ce qui casse, ce que ça coûte — et le journal des erreurs (lib/surveillance/donnees.ts). */
  { id: "surveillance", label: "Surveillance" },
  { id: "corpus", label: "Corpus" },
  /** Les questions que les joueurs ont signalées — la liste que l'équipe relit. */
  { id: "signalements", label: "Signalements" },
  /** Ce que les joueurs écrivent depuis le bouton « Un retour ? » (lib/retours/retours.ts). */
  { id: "retours", label: "Retours" },
  /** Les lots d'astuces écrits hors du jeu, relus avant d'être appliqués (lib/corpus/application.ts). */
  { id: "astuces", label: "Astuces" },
  /** Toutes les questions qui ont un dessin, chacune avec le sien qui se joue (lib/debug/revue-des-dessins.ts). */
  { id: "dessins", label: "Dessins" },
  /** Le brouilleur de réseau, le diagnostic de manette, un autocollant à décoller. */
  { id: "outils", label: "Outils" },
] as const;

export type Onglet = (typeof ONGLETS)[number]["id"];

/** Celui sur lequel on arrive. */
export const ONGLET_PAR_DEFAUT: Onglet = "surveillance";

/** Les noms d'avant, et où chacun a été rangé. */
const ANCIENS: Record<string, Onglet> = {
  systeme: "surveillance",
  eprouver: "surveillance",
  banc: "surveillance",
  regler: "surveillance",
  questions: "corpus",
  projecteur: "surveillance",
  recap: "surveillance",
  animations: "surveillance",
  playoffs: "surveillance",
  bareme: "surveillance",
};

/**
 * La section que cette adresse demande.
 *
 * Tout ce qui n'est ni une section ni un ancien nom retombe sur le défaut :
 * une adresse tapée de travers ouvre l'accueil plutôt qu'une page vide.
 */
export function ongletDemande(param: string | undefined): Onglet {
  if (!param) return ONGLET_PAR_DEFAUT;
  if (ONGLETS.some((o) => o.id === param)) return param as Onglet;
  return ANCIENS[param] ?? ONGLET_PAR_DEFAUT;
}

/** L'adresse d'une section. L'accueil est à la racine : c'est la porte d'entrée. */
export function lienDOnglet(id: Onglet): string {
  return `/debug${id === ONGLET_PAR_DEFAUT ? "" : `?onglet=${id}`}`;
}
