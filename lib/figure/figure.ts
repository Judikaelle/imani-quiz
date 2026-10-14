/**
 * La figure d'un joueur : ce que les autres voient de lui, du salon jusqu'à la
 * trappe.
 *
 * Elle remplace les cinquante animaux emoji (l'ancien lib/duel/avatars.ts), le
 * 11 octobre 2026, d'après la maquette « Atelier des figures » validée par
 * Pierre : une figure qu'on compose — couleur, forme, yeux, bouche, coiffe,
 * accessoire — dans l'atelier (components/figure/atelier.tsx), et que le
 * compte retient d'un appareil à l'autre (lib/figure/compte.ts).
 *
 * Module pur, sans import de lib/db : le client la dessine et la compose, le
 * serveur la valide, et les deux doivent lire la même liste.
 *
 * ELLE VOYAGE DANS LA COLONNE `avatar` QUI PORTAIT L'EMOJI, encodée en texte
 * (`encoderFigure`). Rien ne migre donc dans les tables des parties : une
 * partie d'avant garde son identifiant d'emoji, que `figureDe` traduit en une
 * figure tirée de lui — toujours la même, pour que l'historique ne change pas
 * de visage d'un affichage à l'autre. Plus aucun emoji ne se montre.
 */

export interface Option {
  id: string;
  nom: string;
}

/** Quatorze couleurs ; l'identifiant est la teinte, sans son dièse. */
export const COULEURS = [
  { id: "ff5fa8", nom: "Rose" },
  { id: "ff5a63", nom: "Rouge" },
  { id: "ff8f6b", nom: "Corail" },
  { id: "ff9a3d", nom: "Orange" },
  { id: "ffc63d", nom: "Or" },
  { id: "9be15d", nom: "Pomme" },
  { id: "2ee6c8", nom: "Menthe" },
  { id: "1fb8de", nom: "Cyan" },
  { id: "6d8bff", nom: "Bleu" },
  { id: "a46bff", nom: "Violet" },
  { id: "f7a1ff", nom: "Orchidée" },
  { id: "e8dcff", nom: "Lavande" },
  { id: "fff1d6", nom: "Crème" },
  { id: "3b4466", nom: "Nuit" },
] as const satisfies readonly Option[];

export const FORMES = [
  { id: "rond", nom: "Rond" },
  { id: "oeuf", nom: "Œuf" },
  { id: "goutte", nom: "Goutte" },
  { id: "pave", nom: "Pavé" },
  { id: "fantome", nom: "Fantôme" },
  { id: "nuage", nom: "Nuage" },
  { id: "etoile", nom: "Étoile" },
  { id: "bonbon", nom: "Bonbon" },
] as const satisfies readonly Option[];

export const YEUX = [
  { id: "ronds", nom: "Ronds" },
  { id: "points", nom: "Points" },
  { id: "tarte", nom: "Tarte" },
  { id: "manga", nom: "Manga" },
  { id: "chat", nom: "Chat" },
  { id: "cyclope", nom: "Cyclope" },
  { id: "paupieres", nom: "Paupières" },
  { id: "etoiles", nom: "Étoiles" },
] as const satisfies readonly Option[];

export const BOUCHES = [
  { id: "sourire", nom: "Sourire" },
  { id: "rire", nom: "Rire" },
  { id: "lapin", nom: "Lapin" },
  { id: "oh", nom: "Oh !" },
  { id: "chat", nom: "Chat" },
  { id: "langue", nom: "Langue" },
  { id: "crocs", nom: "Crocs" },
  { id: "moue", nom: "Moue" },
] as const satisfies readonly Option[];

export const COIFFES = [
  { id: "aucune", nom: "Aucune" },
  { id: "couronne", nom: "Couronne" },
  { id: "haut", nom: "Haut-de-forme" },
  { id: "casquette", nom: "Casquette" },
  { id: "bonnet", nom: "Bonnet" },
  { id: "beret", nom: "Béret" },
  { id: "cornes", nom: "Cornes" },
  { id: "helice", nom: "Hélice" },
] as const satisfies readonly Option[];

export const ACCESSOIRES = [
  { id: "aucun", nom: "Aucun" },
  { id: "lunettes", nom: "Lunettes" },
  { id: "soleil", nom: "Solaires" },
  { id: "monocle", nom: "Monocle" },
  { id: "moustache", nom: "Moustache" },
  { id: "noeud", nom: "Nœud" },
  { id: "echarpe", nom: "Écharpe" },
  { id: "rousseur", nom: "Rousseur" },
] as const satisfies readonly Option[];

type IdDe<L extends readonly Option[]> = L[number]["id"];

export interface Figure {
  couleur: IdDe<typeof COULEURS>;
  forme: IdDe<typeof FORMES>;
  yeux: IdDe<typeof YEUX>;
  bouche: IdDe<typeof BOUCHES>;
  coiffe: IdDe<typeof COIFFES>;
  accessoire: IdDe<typeof ACCESSOIRES>;
}

export type Categorie = keyof Figure;

/** Les six réglages, dans l'ordre de l'encodage et des onglets de l'atelier. */
export const CATEGORIES: readonly { id: Categorie; nom: string; options: readonly Option[] }[] = [
  { id: "couleur", nom: "Couleur", options: COULEURS },
  { id: "forme", nom: "Forme", options: FORMES },
  { id: "yeux", nom: "Yeux", options: YEUX },
  { id: "bouche", nom: "Bouche", options: BOUCHES },
  { id: "coiffe", nom: "Coiffe", options: COIFFES },
  { id: "accessoire", nom: "Accessoire", options: ACCESSOIRES },
];

const PREFIXE = "fig:";

/** La figure en texte, pour la colonne `avatar` : `fig:ff5fa8.rond.tarte.sourire.couronne.aucun`. */
export function encoderFigure(f: Figure): string {
  return PREFIXE + CATEGORIES.map((c) => f[c.id]).join(".");
}

/** Une figure lue d'un texte, chaque champ vérifié contre la liste — ou rien. */
export function lireFigure(texte: unknown): Figure | null {
  if (typeof texte !== "string" || !texte.startsWith(PREFIXE)) return null;
  const champs = texte.slice(PREFIXE.length).split(".");
  if (champs.length !== CATEGORIES.length) return null;
  const figure: Record<string, string> = {};
  for (const [i, c] of CATEGORIES.entries()) {
    if (!c.options.some((o) => o.id === champs[i])) return null;
    figure[c.id] = champs[i];
  }
  return figure as unknown as Figure;
}

/** Vrai pour une figure bien formée : la seule chose que le serveur accepte d'écrire. */
export function estFigure(texte: unknown): texte is string {
  return lireFigure(texte) !== null;
}

/** Deux figures pareilles, réglage par réglage. */
export function memeFigure(a: Figure, b: Figure): boolean {
  return CATEGORIES.every((c) => a[c.id] === b[c.id]);
}

/** Le nom d'une option, pour les lecteurs d'écran et l'atelier. */
export function nomDe(categorie: Categorie, id: string): string {
  return CATEGORIES.find((c) => c.id === categorie)?.options.find((o) => o.id === id)?.nom ?? id;
}

/** La figure dite en mots : ce que lit un lecteur d'écran à sa place. */
export function decrireFigure(f: Figure): string {
  const coiffe = f.coiffe === "aucune" ? "" : `, ${nomDe("coiffe", f.coiffe).toLowerCase()}`;
  const accessoire = f.accessoire === "aucun" ? "" : `, ${nomDe("accessoire", f.accessoire).toLowerCase()}`;
  return `${nomDe("forme", f.forme)} ${nomDe("couleur", f.couleur).toLowerCase()}${coiffe}${accessoire}`;
}

/* ---------------------------------------------------------------------------
   LE HASARD, TIRÉ D'UNE GRAINE — le même sur tous les écrans
   --------------------------------------------------------------------------- */

/** FNV-1a sur 32 bits. */
/**
 * Le décalage, en secondes, des animations d'une figure vivante : chacune
 * cligne, respire et regarde ailleurs à son heure, et une table de cinquante
 * ne bat pas des paupières d'un même geste. Tiré du nom, donc le même sur
 * tous les écrans.
 */
export function decalageDeVie(joueur: string): number {
  return (hacher(`vie:${joueur}`) % 6000) / 1000;
}

function hacher(texte: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texte.length; i++) {
    h ^= texte.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 : des nombres dans [0, 1[. */
function tirage(graine: number): () => number {
  let a = graine | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pioche = <T>(liste: readonly T[], r: () => number): T => liste[Math.floor(r() * liste.length)];

/**
 * Une figure tirée d'un texte : la même pour le même texte, partout. Sans
 * coiffe trois fois sur dix, sans accessoire un peu moins d'une fois sur deux
 * — comme le « Au hasard » de l'atelier : tout porter à la fois ferait une
 * foule de carnaval.
 */
export function figureTiree(graine: string, hasard: () => number = tirage(hacher(graine))): Figure {
  const r = hasard;
  return {
    couleur: pioche(COULEURS, r).id,
    forme: pioche(FORMES, r).id,
    yeux: pioche(YEUX, r).id,
    bouche: pioche(BOUCHES, r).id,
    coiffe: r() < 0.3 ? "aucune" : pioche(COIFFES.slice(1), r).id,
    accessoire: r() < 0.45 ? "aucun" : pioche(ACCESSOIRES.slice(1), r).id,
  };
}

/** Une figure au hasard, pour le bouton « Au hasard » — différente de celle qu'on a. */
export function figureAuHasard(actuelle: Figure | null, hasard: () => number = Math.random): Figure {
  let f = figureTiree("", hasard);
  for (let k = 0; k < 6 && actuelle && memeFigure(f, actuelle); k++) f = figureTiree("", hasard);
  return f;
}

/**
 * La figure à montrer pour un joueur.
 *
 * Une figure encodée se lit telle quelle. Un ancien identifiant d'emoji — une
 * partie jouée avant les figures — ou l'absence de figure donnent une figure
 * tirée de lui, ou du nom du joueur : toujours la même, sans trou ni emoji.
 */
export function figureDe(avatar: string | null | undefined, joueur: string): Figure {
  return lireFigure(avatar) ?? figureTiree(avatar ? `emoji:${avatar}` : `joueur:${joueur}`);
}

/* ---------------------------------------------------------------------------
   LES BOTS — tirés au hasard, jamais sous la silhouette de quelqu'un
   --------------------------------------------------------------------------- */

/** Ce qui distingue une silhouette d'un coup d'œil : la couleur et la forme. */
export function paireDe(f: Figure): string {
  return `${f.couleur}.${f.forme}`;
}

/** Les cent douze paires possibles. Assez pour une royale pleine de silhouettes toutes différentes. */
export const PAIRES: readonly string[] = COULEURS.flatMap((c) => FORMES.map((f) => `${c.id}.${f.id}`));

/**
 * La figure d'un bot : tirée de son nom, sans reprendre une paire couleur et
 * forme déjà prise dans la partie (`prises`).
 *
 * Décidé par Pierre le 11 octobre 2026 : un bot ne porte jamais la silhouette
 * d'une personne présente — à cinquante, c'est à elle qu'on se repère. Il
 * garde ses yeux, sa bouche et sa coiffe ; seule sa paire change, pour la
 * première libre dans un ordre tiré de son nom. Toutes prises — plus de cent
 * douze places, ce qu'aucun mode n'admet —, il garde la sienne.
 */
export function figureDeBot(username: string, prises: ReadonlySet<string>): Figure {
  const r = tirage(hacher(`bot:${username}`));
  const f = figureTiree(`bot:${username}`, r);
  if (!prises.has(paireDe(f))) return f;
  const ordre = [...PAIRES].sort((a, b) => hacher(`${username}|${a}`) - hacher(`${username}|${b}`));
  const libre = ordre.find((p) => !prises.has(p));
  if (!libre) return f;
  const [couleur, forme] = libre.split(".") as [Figure["couleur"], Figure["forme"]];
  return { ...f, couleur, forme };
}
