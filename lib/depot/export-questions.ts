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

/**
 * Les tables d'une sauvegarde Hyphe dont l'export a besoin.
 *
 * Une ligne par table, telle que la sauvegarde l'écrit : les noms sont ceux
 * des colonnes SQL, pas ceux du schéma Drizzle.
 */
export interface TablesDeSauvegarde {
  quiz_question: Record<string, unknown>[];
  document: Record<string, unknown>[];
  entity_type: Record<string, unknown>[];
  document_type: Record<string, unknown>[];
}

/**
 * Relit une valeur que la base garde en texte JSON.
 *
 * La sauvegarde recopie les colonnes telles quelles : `choices` y est une
 * CHAÎNE `'["a","b"]'`, là où le client Drizzle rend déjà un tableau. Les deux
 * passent ici, parce que les deux arrivent — selon qu'on exporte depuis une
 * sauvegarde ou depuis une base vivante.
 */
function peutEtreJson(v: unknown): unknown {
  if (typeof v !== "string") return v ?? null;
  try {
    return JSON.parse(v);
  } catch {
    // Une chaîne qui n'est pas du JSON est une vraie chaîne : on la rend.
    return v;
  }
}

/**
 * Le corpus d'une sauvegarde, prêt à écrire.
 *
 * C'EST LE SEUL CHEMIN QUI MARCHE SANS SECRET. La base de contenu appartient
 * à Hyphe, et son adresse est marquée « Sensitive » chez Vercel : elle ne se
 * relit plus, par personne. La sauvegarde quotidienne de Hyphe, elle, est un
 * dossier de fichiers JSON sur le disque — un par table.
 *
 * Les thèmes se prennent sur la fiche, comme dans Debug › Corpus : une
 * question n'en porte pas, sa fiche oui.
 */
export function depuisUneSauvegarde(tables: TablesDeSauvegarde): QuestionExportee[] {
  const fiches = new Map(tables.document.map((d) => [d.id as string, (d.title as string) ?? ""]));
  const slugs = new Map(tables.entity_type.map((t) => [t.id as string, t.slug as string]));
  const themes = new Map<string, string[]>();
  for (const dt of tables.document_type) {
    const slug = slugs.get(dt.type_id as string);
    if (!slug) continue;
    const doc = dt.document_id as string;
    themes.set(doc, [...(themes.get(doc) ?? []), slug]);
  }

  const questions = tables.quiz_question.map((q): QuestionExportee => {
    const doc = q.document_id as string;
    return {
      id: q.id as string,
      themes: (themes.get(doc) ?? []).join(",") || null,
      fiche: fiches.get(doc) ?? "",
      mode: (q.mode as string) ?? "",
      difficulte: (q.difficulty as string | null) ?? null,
      enonce: (q.question as string) ?? "",
      choix: peutEtreJson(q.choices) as string[] | null,
      reponse: (q.answer as string) ?? "",
      reponsesAcceptees: peutEtreJson(q.accepted_answers) as string[] | null,
      notesParChoix: peutEtreJson(q.choice_notes) as Record<string, string> | null,
      explication: (q.explanation as string | null) ?? null,
      astuce: (q.mnemonic as string | null) ?? null,
      variantes: peutEtreJson(q.variantes) as string[] | null,
      verification: (q.fact_check as string) ?? "",
      noteDeVerification: (q.fact_check_note as string | null) ?? null,
      image: (q.image as string | null) ?? null,
      // La sauvegarde garde l'instant en secondes, comme SQLite.
      creeeLe: q.created_at ? new Date(Number(q.created_at) * 1000).toISOString().slice(0, 10) : null,
    };
  });

  // Par fiche puis par énoncé : on relit un export en cherchant un sujet, pas
  // un identifiant. `localeCompare` en français range les accents à leur place.
  return questions.sort(
    (a, b) => a.fiche.localeCompare(b.fiche, "fr") || a.enonce.localeCompare(b.enonce, "fr"),
  );
}
