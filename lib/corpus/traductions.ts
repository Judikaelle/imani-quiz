/**
 * Les traductions du corpus, des fichiers de lot à la table `question_traduction`.
 *
 * Les lots vivent dans lib/corpus/traductions/<langue>/lot-NNN.json — un
 * tableau, une entrée par question française. Ils ont été écrits hors du jeu
 * le 4 décembre 2026 (les 3 238 questions vérifiées, en anglais), puis versés
 * dans la base de questions par `npm run traductions:importer`.
 *
 * Ce module ne lit ni n'écrit de fichier : il dit ce qu'un lot a de faux, et
 * écrit des lignes déjà vérifiées dans une base qu'on lui donne.
 */
import { sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { questionTraduction } from "@/lib/db/schema";

/** Une entrée de lot, telle que les traducteurs l'ont écrite. */
export interface QuestionTraduite {
  id: string;
  statut: "traduite" | "a-adapter";
  /** Pourquoi elle est à adapter, en français. */
  raison?: string;
  enonce: string;
  reponse: string;
  /** La bonne d'abord, comme en français. */
  choix: string[];
  /** Clés = mauvaises propositions dans la langue du lot. */
  notesParChoix: Record<string, string> | null;
  explication: string | null;
  astuce: string | null;
}

/** Les règles du corpus français, que la traduction garde (AGENTS.md). */
export const PROPOSITION_MAX = 60;
export const ASTUCE_MAX = 100;

/**
 * Ce qui empêche un lot d'entrer dans la base — une phrase par défaut.
 *
 * Un lot qui en a un n'écrit rien : la base n'a jamais de demi-lot.
 */
export function defautsDuLotTraduit(lot: unknown): string[] {
  if (!Array.isArray(lot)) return ["le lot n'est pas un tableau"];
  const defauts: string[] = [];
  const vus = new Set<string>();
  lot.forEach((q: QuestionTraduite, i) => {
    const qui = `#${i} ${typeof q?.id === "string" ? q.id.slice(0, 8) : "?"}`;
    if (!q || typeof q.id !== "string" || !q.id) return void defauts.push(`${qui} : pas d'identifiant`);
    if (vus.has(q.id)) defauts.push(`${qui} : identifiant en double`);
    vus.add(q.id);
    if (q.statut !== "traduite" && q.statut !== "a-adapter") defauts.push(`${qui} : statut inconnu « ${q.statut} »`);
    if (q.statut === "a-adapter" && !q.raison) defauts.push(`${qui} : à adapter, sans raison`);
    if (!q.enonce?.trim()) defauts.push(`${qui} : énoncé vide`);
    if (!Array.isArray(q.choix) || q.choix.length < 2) return void defauts.push(`${qui} : propositions manquantes`);
    if (q.reponse !== q.choix[0]) defauts.push(`${qui} : la bonne réponse n'est pas en tête`);
    if (new Set(q.choix).size !== q.choix.length) defauts.push(`${qui} : deux propositions identiques`);
    for (const c of q.choix) if (c.length > PROPOSITION_MAX) defauts.push(`${qui} : proposition de ${c.length} caractères`);
    if (q.astuce && q.astuce.length > ASTUCE_MAX) defauts.push(`${qui} : astuce de ${q.astuce.length} caractères`);
    if (q.notesParChoix) {
      const fausses = new Set(q.choix.slice(1));
      for (const cle of Object.keys(q.notesParChoix))
        if (!fausses.has(cle)) defauts.push(`${qui} : note sur « ${cle} », qui n'est pas une mauvaise proposition`);
    }
  });
  return defauts;
}

/** Les lignes d'un lot vérifié, pour une langue. */
export function lignesDuLot(lot: QuestionTraduite[], langue: string, nomDuLot: string) {
  return lot.map((q) => ({
    questionId: q.id,
    langue,
    statut: q.statut,
    raison: q.statut === "a-adapter" ? (q.raison ?? null) : null,
    question: q.enonce,
    choices: q.choix,
    answer: q.reponse,
    choiceNotes: q.notesParChoix && Object.keys(q.notesParChoix).length ? q.notesParChoix : null,
    explanation: q.explication || null,
    mnemonic: q.astuce || null,
    lot: nomDuLot,
  }));
}

export type LigneTraduite = ReturnType<typeof lignesDuLot>[number];

/**
 * Écrit les lignes, en remplaçant la traduction déjà là pour la même question
 * et la même langue : relancer l'import après une retouche du lot la reporte.
 *
 * Une ligne dont la question française n'existe pas dans cette base est
 * laissée — la clé étrangère la refuserait — et rendue, pour être dite.
 */
export async function ecrireLesTraductions(db: DrizzleDb, lignes: LigneTraduite[]): Promise<{ ecrites: number; orphelines: string[] }> {
  const existantes = new Set(
    (await db.all<{ id: string }>(sql`select id from quiz_question`)).map((r) => r.id),
  );
  const aEcrire = lignes.filter((l) => existantes.has(l.questionId));
  const orphelines = lignes.filter((l) => !existantes.has(l.questionId)).map((l) => l.questionId);
  // Par paquets : une requête par ligne coûterait un aller-retour chacune
  // vers la base distante, et 3 000 lignes d'un coup dépasseraient la taille
  // d'une requête.
  for (let i = 0; i < aEcrire.length; i += 100) {
    const paquet = aEcrire.slice(i, i + 100);
    await db
      .insert(questionTraduction)
      .values(paquet)
      .onConflictDoUpdate({
        target: [questionTraduction.questionId, questionTraduction.langue],
        set: {
          statut: sql`excluded.statut`,
          raison: sql`excluded.raison`,
          question: sql`excluded.question`,
          choices: sql`excluded.choices`,
          answer: sql`excluded.answer`,
          choiceNotes: sql`excluded.choice_notes`,
          explanation: sql`excluded.explanation`,
          mnemonic: sql`excluded.mnemonic`,
          lot: sql`excluded.lot`,
          majLe: sql`(unixepoch())`,
        },
      })
      .run();
  }
  return { ecrites: aEcrire.length, orphelines };
}

/**
 * Reporte dans un lot l'anglais qu'a écrit le script d'application des
 * astuces (`mnemonic`, `explanation`, au nom du schéma). Le lot fait foi pour
 * `traductions:importer` : sans ce report, le prochain import défaisait
 * l'écriture. Rend vrai si le lot a changé.
 */
export function reporterDansLeLot(lot: QuestionTraduite[], anglais: Map<string, { mnemonic?: string | null; explanation?: string | null }>): boolean {
  let change = false;
  for (const q of lot) {
    const en = anglais.get(q.id);
    if (!en) continue;
    if ("mnemonic" in en) q.astuce = en.mnemonic ?? null;
    if ("explanation" in en) q.explication = en.explanation ?? null;
    change = true;
  }
  return change;
}
