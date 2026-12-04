/**
 * Les sections du mode debug, et les adresses qui y menaient avant.
 *
 * Il y avait neuf onglets, et trois se recouvraient. La coupure est maintenant
 * celle du geste : éprouver une situation, fouiller le corpus, regarder ce qui
 * s'est passé. « Régler » — le Banc d'essai du reveal — est parti le
 * 27 novembre 2026 : il ne servait plus, et plus rien ne le vérifiait.
 *
 * Les anciens identifiants continuent de mener quelque part. Ils vivaient dans
 * l'adresse — c'était le but : une vue du debug se partage d'un lien et se
 * garde en marque-page — donc les casser reviendrait à casser des liens qu'on
 * s'est donnés entre nous, et les parcours qui les emploient.
 */
export const ONGLETS = [
  { id: "eprouver", label: "Éprouver" },
  { id: "corpus", label: "Corpus" },
  /** Toutes les questions qui ont un dessin, chacune avec le sien qui se joue (lib/debug/revue-des-dessins.ts). */
  { id: "dessins", label: "Dessins" },
  /** Les lots d'astuces écrits hors du jeu, relus avant d'être appliqués (lib/corpus/application.ts). */
  { id: "astuces", label: "Astuces" },
  /** Le site tient-il, qui joue, ce qui casse, ce que ça coûte (lib/surveillance/donnees.ts). */
  { id: "surveillance", label: "Surveillance" },
  { id: "systeme", label: "Système" },
  /** Les questions que les joueurs ont signalées — la liste que l'équipe relit. */
  { id: "signalements", label: "Signalements" },
] as const;

export type Onglet = (typeof ONGLETS)[number]["id"];

/** Celui sur lequel on arrive : le premier. C'était le Banc, retiré depuis. */
export const ONGLET_PAR_DEFAUT: Onglet = "eprouver";

/** Les neuf d'avant, et où chacun a été rangé — le Banc et « Régler », partis, mènent à l'accueil. */
const ANCIENS: Record<string, Onglet> = {
  banc: ONGLET_PAR_DEFAUT,
  regler: ONGLET_PAR_DEFAUT,
  questions: "corpus",
  projecteur: "eprouver",
  recap: "eprouver",
  animations: "eprouver",
  playoffs: "eprouver",
  bareme: "eprouver",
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

/**
 * Les outils d'« Éprouver », et celui qu'on ouvre.
 *
 * Deux outils dans une section, un seul monté à la fois. Ils étaient quatre :
 * « Une partie fabriquée » ouvrait le reveal d'un duel, et « Un match en
 * Playoffs » le résumé d'un match de duel — partis avec lui, le 4 octobre
 * 2026. Les mettre
 * tous à l'écran coûtait une page entière à hydrater — le panneau des pièces
 * monte à lui seul le décompte, la course, le tableau et la frappe — et les
 * parcours qui passent par là s'en sont plaints avant nous : deux d'entre eux
 * sont tombés en dépassement de temps le jour où la section les a réunis.
 *
 * Dans l'adresse, comme les sections : un outil se partage d'un lien.
 */
export const OUTILS = [
  { id: "pieces", label: "Les pièces du reveal" },
  { id: "bareme", label: "Le barème" },
] as const;

export type Outil = (typeof OUTILS)[number]["id"];

/** Celui qu'on ouvre par défaut, le premier. */
export const OUTIL_PAR_DEFAUT: Outil = "pieces";

/**
 * Les anciens onglets d'où l'on vient, et l'outil qu'ils désignaient — ceux
 * des outils retirés avec le duel retombent sur le défaut.
 */
const ANCIENS_OUTILS: Record<string, Outil> = {
  animations: "pieces",
  bareme: "bareme",
};

/**
 * L'outil que cette adresse demande.
 *
 * `onglet` compte autant que `outil` : une adresse gardée sur
 * `?onglet=bareme` doit rouvrir le barème, et non l'outil par défaut sous
 * prétexte que le paramètre a changé de nom.
 */
export function outilDemande(outil: string | undefined, onglet: string | undefined): Outil {
  if (outil && OUTILS.some((o) => o.id === outil)) return outil as Outil;
  return (onglet ? ANCIENS_OUTILS[onglet] : undefined) ?? OUTIL_PAR_DEFAUT;
}
