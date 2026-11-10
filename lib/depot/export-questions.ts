/**
 * Mettre tout le corpus de questions dans deux fichiers qu'on peut envoyer.
 *
 * Le besoin est banal — « partage-moi les questions » — et il n'avait aucune
 * réponse : les énoncés vivent dans la base de contenu de Hyphe, et les lire
 * demandait une console et du SQL. Chacun bricolait sa requête, et personne
 * n'exportait tout à fait les mêmes colonnes.
 *
 * Deux fichiers plutôt qu'un, parce qu'ils ne servent pas à la même chose :
 *
 * - le CSV s'ouvre dans un tableur et se relit à l'œil. Il aplatit : une
 *   liste de choix devient une cellule, les notes par choix une cellule de
 *   plusieurs lignes. C'est celui qu'on partage à quelqu'un qui veut LIRE.
 * - le JSON garde les structures telles que la base les porte. C'est celui
 *   qu'on garde si le fichier doit être relu par un programme.
 *
 * Le CSV sépare au point-virgule et commence par une marque d'octets (BOM) :
 * sans elle, Excel en français lit « Ã© » là où il y a « é », et sans le
 * point-virgule il met toute la ligne dans la première colonne. Les deux
 * ensemble sont ce qui s'ouvre d'un double-clic des deux côtés.
 */

/** Une question, telle qu'elle part dans les fichiers. */
export type QuestionExportee = {
  id: string;
  /** Les thèmes de la fiche dont la question est tirée, séparés par des virgules. */
  themes: string | null;
  fiche: string;
  mode: string;
  /** « expert » est ce que le jeu appelle « Difficile ». Nul tant qu'elle n'a pas été reprise. */
  difficulte: string | null;
  enonce: string;
  choix: string[] | null;
  reponse: string;
  reponsesAcceptees: string[] | null;
  notesParChoix: Record<string, string> | null;
  explication: string | null;
  astuce: string | null;
  variantes: string[] | null;
  verification: string;
  noteDeVerification: string | null;
  image: string | null;
  /** Déjà en texte (AAAA-MM-JJ) : un tableur n'a pas à deviner un fuseau. */
  creeeLe: string | null;
};

/** Ce qui sépare les valeurs d'une liste dans une cellule. */
const SEPARATEUR_DE_LISTE = " | ";

/** La marque d'octets qui dit « UTF-8 » à Excel. */
export const BOM = "﻿";

/** Le point-virgule, et pas la virgule : les énoncés en sont pleins. */
export const SEPARATEUR = ";";

/** Une liste dans une cellule, ou une cellule vide. */
export function listeLisible(valeurs: readonly string[] | null | undefined): string {
  if (!valeurs || valeurs.length === 0) return "";
  return valeurs.join(SEPARATEUR_DE_LISTE);
}

/**
 * Les notes par choix, une par ligne, dans une seule cellule.
 *
 * `{ "Paris": "c'est la capitale" }` devient `Paris → c'est la capitale`. La
 * flèche plutôt que deux-points : une note en contient souvent.
 */
export function notesLisibles(notes: Record<string, string> | null | undefined): string {
  if (!notes) return "";
  const lignes = Object.entries(notes).map(([choix, note]) => `${choix} → ${note}`);
  return lignes.join("\n");
}

/**
 * Une valeur prête pour une cellule CSV.
 *
 * On ne met des guillemets que quand il le faut — un fichier sans guillemets
 * partout se relit à l'œil — mais il le faut dès qu'il y a un séparateur, un
 * guillemet, un retour à la ligne, ou une espace au bord que le tableur
 * mangerait. Un guillemet interne se double, comme le veut le format.
 */
export function champCsv(valeur: string | null | undefined): string {
  const texte = valeur ?? "";
  const aBesoin =
    texte.includes(SEPARATEUR) ||
    texte.includes('"') ||
    texte.includes("\n") ||
    texte.includes("\r") ||
    texte !== texte.trim();
  if (!aBesoin) return texte;
  return `"${texte.replaceAll('"', '""')}"`;
}

/** Les colonnes du CSV, dans l'ordre, et comment chacune se lit. */
export const COLONNES: readonly [string, (q: QuestionExportee) => string][] = [
  ["id", (q) => q.id],
  ["thèmes", (q) => q.themes ?? ""],
  ["fiche", (q) => q.fiche],
  ["mode", (q) => q.mode],
  ["difficulté", (q) => q.difficulte ?? ""],
  ["énoncé", (q) => q.enonce],
  ["choix", (q) => listeLisible(q.choix)],
  ["réponse", (q) => q.reponse],
  ["réponses acceptées", (q) => listeLisible(q.reponsesAcceptees)],
  ["notes par choix", (q) => notesLisibles(q.notesParChoix)],
  ["explication", (q) => q.explication ?? ""],
  ["astuce", (q) => q.astuce ?? ""],
  ["variantes", (q) => listeLisible(q.variantes)],
  ["vérification", (q) => q.verification],
  ["note de vérification", (q) => q.noteDeVerification ?? ""],
  ["image", (q) => q.image ?? ""],
  ["créée le", (q) => q.creeeLe ?? ""],
];

/**
 * Le corpus en CSV, en-tête compris.
 *
 * Les lignes se terminent par CRLF : c'est ce que le format demande, et ce
 * qu'attendent les tableurs qui lisent le moins bien.
 */
export function enCsv(questions: readonly QuestionExportee[]): string {
  const lignes = [
    COLONNES.map(([titre]) => champCsv(titre)).join(SEPARATEUR),
    ...questions.map((q) => COLONNES.map(([, lire]) => champCsv(lire(q))).join(SEPARATEUR)),
  ];
  return BOM + lignes.join("\r\n") + "\r\n";
}

/** Le corpus en JSON, indenté — il sera lu par des yeux avant des programmes. */
export function enJson(questions: readonly QuestionExportee[]): string {
  return JSON.stringify(questions, null, 2) + "\n";
}

/**
 * Le nom d'un fichier d'export : `questions-2026-11-10.csv`.
 *
 * La date et non l'instant : on en fait un par jour au plus, et un nom qu'on
 * peut dire à voix haute vaut mieux qu'un horodatage à la seconde. Refaire
 * l'export le même jour réécrit le fichier du jour, ce qui est ce qu'on veut.
 */
export function nomDExport(date: Date, extension: string): string {
  const jour = date.toISOString().slice(0, 10);
  return `questions-${jour}.${extension}`;
}
