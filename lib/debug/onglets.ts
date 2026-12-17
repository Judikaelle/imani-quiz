/**
 * Les sections du mode debug, et les adresses qui y menaient avant.
 *
 * Le 14 décembre 2026, Pierre a réordonné le debug en sept onglets : un
 * tableau de bord où l'on arrive (« est-ce que tout va bien, et qu'est-ce qui
 * m'attend ? »), une boîte de réception qui réunit signalements et retours,
 * les erreurs du serveur à part, les joueurs, le contenu (corpus, astuces,
 * dessins), le journal complet, et les outils.
 *
 * Les anciens identifiants continuent de mener quelque part. Ils vivaient dans
 * l'adresse — c'était le but : une vue du debug se partage d'un lien et se
 * garde en marque-page — donc les casser reviendrait à casser des liens qu'on
 * s'est donnés entre nous.
 */
export const ONGLETS = [
  /** Le site tient-il, ce qui attend, qui joue, ce que ça coûte (lib/surveillance/donnees.ts). */
  { id: "tableau", label: "🏠 Tableau de bord" },
  /** Les questions signalées et les retours des joueurs, à traiter d'abord. */
  { id: "boite", label: "📥 Boîte de réception" },
  /** Le journal des erreurs, avec la « réf. » qu'affiche l'écran « Ça a cassé ». */
  { id: "erreurs", label: "🚨 Erreurs" },
  /** Les dernières parties, les salons ouverts, les pseudos des invités (lib/debug/joueurs.ts). */
  { id: "joueurs", label: "👥 Joueurs" },
  /** La fiche d'un pseudo (lib/debug/joueur.ts) — hors du menu : on l'ouvre en cliquant un pseudo. */
  { id: "joueur", label: "👤 Joueur" },
  /** Le corpus, les lots d'astuces et les dessins — voir SECTIONS_DU_CONTENU. */
  { id: "contenu", label: "📚 Contenu" },
  /** Le journal des livraisons en entier, coulisses comprises. */
  { id: "journal", label: "📜 Journal" },
  /** Le reveal de l'Arène, le brouilleur de réseau, le diagnostic de manette, un autocollant. */
  { id: "outils", label: "🔧 Outils" },
] as const;

export type Onglet = (typeof ONGLETS)[number]["id"];

/** Celui sur lequel on arrive. */
export const ONGLET_PAR_DEFAUT: Onglet = "tableau";

export const SECTIONS_DU_CONTENU = [
  { id: "corpus", label: "Corpus" },
  /** Les lots d'astuces écrits hors du jeu, relus avant d'être appliqués (lib/corpus/application.ts). */
  { id: "astuces", label: "Astuces" },
  /** Toutes les questions qui ont un dessin, chacune avec le sien qui se joue (lib/debug/revue-des-dessins.ts). */
  { id: "dessins", label: "Dessins" },
] as const;

export type SectionDuContenu = (typeof SECTIONS_DU_CONTENU)[number]["id"];

const estSection = (s: string | undefined): s is SectionDuContenu => SECTIONS_DU_CONTENU.some((x) => x.id === s);

/** Les noms d'avant, et où chacun a été rangé. */
const ANCIENS: Record<string, Onglet> = {
  surveillance: "tableau",
  systeme: "tableau",
  eprouver: "tableau",
  banc: "tableau",
  regler: "tableau",
  projecteur: "tableau",
  recap: "tableau",
  animations: "tableau",
  playoffs: "tableau",
  bareme: "tableau",
  signalements: "boite",
  retours: "boite",
  questions: "contenu",
  corpus: "contenu",
  astuces: "contenu",
  dessins: "contenu",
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

/**
 * La vue du Contenu : celle que nomme `section`, ou celle de l'ancien onglet
 * (`?onglet=astuces` était une section à lui), ou le corpus.
 */
export function sectionDuContenu(onglet: string | undefined, section: string | undefined): SectionDuContenu {
  if (estSection(onglet)) return onglet;
  return estSection(section) ? section : "corpus";
}

/** L'adresse d'une section. L'accueil est à la racine : c'est la porte d'entrée. */
export function lienDOnglet(id: Onglet): string {
  return `/debug${id === ONGLET_PAR_DEFAUT ? "" : `?onglet=${id}`}`;
}

/** L'adresse d'une vue du Contenu, avec ses propres paramètres. Le corpus est la vue par défaut. */
export function lienDuContenu(section: SectionDuContenu, params: Record<string, string> = {}): string {
  const p = new URLSearchParams({ onglet: "contenu", ...(section === "corpus" ? {} : { section }), ...params });
  return `/debug?${p.toString()}`;
}

/** La fiche d'un pseudo, où qu'on le lise dans le debug. */
export function lienDuJoueur(pseudo: string): string {
  return `/debug?${new URLSearchParams({ onglet: "joueur", pseudo }).toString()}`;
}
