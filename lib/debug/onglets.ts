/**
 * Les sections du mode debug, et les adresses qui y menaient avant.
 *
 * Il y avait neuf onglets, et trois se recouvraient. La coupure est maintenant
 * celle du geste : régler le reveal, éprouver une situation, fouiller le
 * corpus, regarder ce qui s'est passé.
 *
 * Les anciens identifiants continuent de mener quelque part. Ils vivaient dans
 * l'adresse — c'était le but : une vue du debug se partage d'un lien et se
 * garde en marque-page — donc les casser reviendrait à casser des liens qu'on
 * s'est donnés entre nous, et les parcours qui les emploient.
 */
export const ONGLETS = [
  { id: "regler", label: "Régler" },
  { id: "eprouver", label: "Éprouver" },
  { id: "corpus", label: "Corpus" },
  { id: "systeme", label: "Système" },
  /** Les questions que les joueurs ont signalées — la liste que l'équipe relit. */
  { id: "signalements", label: "Signalements" },
] as const;

export type Onglet = (typeof ONGLETS)[number]["id"];

/** Celui sur lequel on arrive : le Banc, où l'on passe ses soirées. */
export const ONGLET_PAR_DEFAUT: Onglet = "regler";

/** Les neuf d'avant, et où chacun a été rangé. */
const ANCIENS: Record<string, Onglet> = {
  banc: "regler",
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
 * une adresse tapée de travers ouvre le Banc plutôt qu'une page vide.
 */
export function ongletDemande(param: string | undefined): Onglet {
  if (!param) return ONGLET_PAR_DEFAUT;
  if (ONGLETS.some((o) => o.id === param)) return param as Onglet;
  return ANCIENS[param] ?? ONGLET_PAR_DEFAUT;
}

/** L'adresse d'une section. Le Banc est à la racine : c'est la porte d'entrée. */
export function lienDOnglet(id: Onglet): string {
  return `/debug${id === ONGLET_PAR_DEFAUT ? "" : `?onglet=${id}`}`;
}

/**
 * Les outils d'« Éprouver », et celui qu'on ouvre.
 *
 * Quatre outils dans une section, mais un seul monté à la fois. Les mettre
 * tous à l'écran coûtait une page entière à hydrater — le panneau des pièces
 * monte à lui seul le décompte, la course, le tableau et la frappe — et les
 * parcours qui passent par là s'en sont plaints avant nous : deux d'entre eux
 * sont tombés en dépassement de temps le jour où la section les a réunis.
 *
 * Dans l'adresse, comme les sections : un outil se partage d'un lien.
 */
export const OUTILS = [
  { id: "partie", label: "Une partie fabriquée" },
  { id: "pieces", label: "Les pièces du reveal" },
  { id: "playoffs", label: "Un match en Playoffs" },
  { id: "bareme", label: "Le barème" },
] as const;

export type Outil = (typeof OUTILS)[number]["id"];

/** Celui qu'on ouvre par défaut : fabriquer une partie est ce qu'on vient faire. */
export const OUTIL_PAR_DEFAUT: Outil = "partie";

/** Les anciens onglets d'où l'on vient, et l'outil qu'ils désignaient. */
const ANCIENS_OUTILS: Record<string, Outil> = {
  projecteur: "partie",
  recap: "partie",
  animations: "pieces",
  playoffs: "playoffs",
  bareme: "bareme",
};

/**
 * L'outil que cette adresse demande.
 *
 * `onglet` compte autant que `outil` : une adresse gardée sur
 * `?onglet=playoffs` doit rouvrir le simulateur de match, et non le formulaire
 * de partie sous prétexte que le paramètre a changé de nom.
 */
export function outilDemande(outil: string | undefined, onglet: string | undefined): Outil {
  if (outil && OUTILS.some((o) => o.id === outil)) return outil as Outil;
  return (onglet ? ANCIENS_OUTILS[onglet] : undefined) ?? OUTIL_PAR_DEFAUT;
}
