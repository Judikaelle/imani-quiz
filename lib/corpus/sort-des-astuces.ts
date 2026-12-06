import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { astuceDeLot, questionRetouche, questionTraduction, quizQuestion } from "@/lib/db/schema";
import { viderCacheQuestions } from "@/lib/duel/cache-questions";
import { getDuelDb } from "@/lib/duel/db";
import { type Decision, DECISIONS, type EtatDAstuce, jugerCorrection, type Sort } from "./application";
import { lotDAstuces } from "./astuces";

/**
 * Le sort des lots d'astuces, dans la base de jeu — et leur écriture dans la
 * base de questions.
 *
 * Trancher (Debug › Astuces) n'écrit QUE la décision : rien ne touche aux
 * questions que les joueurs voient tant que Pierre n'a pas lancé le script
 * d'application, après une sauvegarde. Appliquer écrit la question, puis sa
 * trace au journal des retouches — dans cet ordre, comme lib/debug/retouche.ts :
 * une trace sans retouche mentirait.
 */

export interface SortLu extends Sort {
  username: string;
  decideeLe: Date | null;
}

/** Le sort de chaque entrée d'un lot qui en a un. */
export async function lireSorts(numero: number): Promise<Map<string, SortLu>> {
  const lignes = await getDuelDb().select().from(astuceDeLot).where(eq(astuceDeLot.lot, numero)).all();
  return new Map(
    lignes.map((l) => [
      l.questionId,
      {
        decision: l.decision,
        astuce: l.astuce,
        information: l.information,
        appliqueeLe: l.appliqueeLe,
        username: l.username,
        decideeLe: l.decideeLe,
      },
    ]),
  );
}

/**
 * Tranche une entrée : la garder, la corriger, ou l'écarter.
 *
 * `username` vient de la session, vérifiée par l'action. On retranche autant
 * qu'on veut jusqu'à l'application ; ensuite, la question se retouche dans
 * Debug › Corpus, comme toutes les autres.
 */
export async function trancher(
  username: string,
  numero: number,
  questionId: string,
  decision: Decision,
  correction: { astuce: string; information: string } | null = null,
  quand = new Date(),
): Promise<{ ok: true } | { ok: false; erreurs: string[] }> {
  if (!DECISIONS.includes(decision)) return { ok: false, erreurs: [`Décision inconnue : « ${decision} ».`] };
  if (!lotDAstuces(numero)?.entrees.some((e) => e.id === questionId)) {
    return { ok: false, erreurs: [`Cette question n'est pas dans le lot ${numero}.`] };
  }
  const deja = (await lireSorts(numero)).get(questionId);
  if (deja?.appliqueeLe) {
    return { ok: false, erreurs: ["Déjà appliquée : elle se retouche maintenant dans Debug › Corpus."] };
  }
  let astuce: string | null = null;
  let information: string | null = null;
  if (decision === "corrigee") {
    const c = correction ?? { astuce: "", information: "" };
    const erreurs = jugerCorrection(c.astuce, c.information);
    if (erreurs.length) return { ok: false, erreurs };
    astuce = c.astuce.trim() || null;
    information = c.information.trim() || null;
  }
  const valeurs = { decision, astuce, information, username, decideeLe: quand };
  await getDuelDb()
    .insert(astuceDeLot)
    .values({ questionId, lot: numero, ...valeurs })
    .onConflictDoUpdate({ target: astuceDeLot.questionId, set: valeurs })
    .run();
  return { ok: true };
}

/** Ce que la base de questions dit de chaque question demandée. */
export async function lireEtats(ids: string[]): Promise<Map<string, EtatDAstuce & { question: string; answer: string }>> {
  if (ids.length === 0) return new Map();
  const lignes = await getDb()
    .select({
      id: quizQuestion.id,
      question: quizQuestion.question,
      answer: quizQuestion.answer,
      mnemonic: quizQuestion.mnemonic,
      explanation: quizQuestion.explanation,
    })
    .from(quizQuestion)
    .where(inArray(quizQuestion.id, ids))
    .all();
  return new Map(lignes.map(({ id, ...reste }) => [id, reste]));
}

/** L'astuce et l'explication anglaises de chaque question qui en a une. */
export async function lireEtatsAnglais(ids: string[]): Promise<Map<string, EtatDAstuce>> {
  if (ids.length === 0) return new Map();
  const lignes = await getDb()
    .select({ id: questionTraduction.questionId, mnemonic: questionTraduction.mnemonic, explanation: questionTraduction.explanation })
    .from(questionTraduction)
    .where(and(eq(questionTraduction.langue, "en"), inArray(questionTraduction.questionId, ids)))
    .all();
  return new Map(lignes.map(({ id, ...reste }) => [id, reste]));
}

/**
 * Écrit une entrée dans la base de questions, et la consigne.
 *
 * Le journal porte chaque champ avant et après, plus le numéro du lot : de
 * quoi revenir en arrière à la main, et savoir d'où vient une astuce. La
 * question ne passe pas « vérifiée » : la relecture a jugé l'astuce, pas les
 * faits de la question.
 */
export async function appliquer(
  username: string,
  numero: number,
  questionId: string,
  avant: EtatDAstuce,
  ecrire: Partial<EtatDAstuce>,
  // La traduction anglaise, écrite dans le même geste (lib/corpus/application.ts, cibleAnglaiseDe).
  anglais?: { avant: EtatDAstuce; ecrire: Partial<EtatDAstuce> },
  quand = new Date(),
): Promise<void> {
  const champs = Object.keys(ecrire) as (keyof EtatDAstuce)[];
  const champsEn = Object.keys(anglais?.ecrire ?? {}) as (keyof EtatDAstuce)[];
  if (champs.length) await getDb().update(quizQuestion).set(ecrire).where(eq(quizQuestion.id, questionId)).run();
  if (anglais && champsEn.length) {
    await getDb()
      .update(questionTraduction)
      .set({ ...anglais.ecrire, majLe: quand })
      .where(and(eq(questionTraduction.questionId, questionId), eq(questionTraduction.langue, "en")))
      .run();
  }
  if (champs.length || champsEn.length) {
    await getDuelDb()
      .insert(questionRetouche)
      .values({
        questionId,
        username,
        changements: {
          ...Object.fromEntries(champs.map((c) => [c, { avant: avant[c], apres: ecrire[c] }])),
          ...Object.fromEntries(champsEn.map((c) => [`${c}En`, { avant: anglais!.avant[c], apres: anglais!.ecrire[c] }])),
          lotDAstuces: { avant: null, apres: numero },
        },
      })
      .run();
  }
  await getDuelDb()
    .insert(astuceDeLot)
    .values({ questionId, lot: numero, username, appliqueeLe: quand })
    .onConflictDoUpdate({ target: astuceDeLot.questionId, set: { appliqueeLe: quand } })
    .run();
  if (champs.length || champsEn.length) viderCacheQuestions();
}
