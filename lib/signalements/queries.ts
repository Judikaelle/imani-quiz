import { alerterNouveau } from "@/lib/surveillance/alerte";
import { reserverUnEssai, SIGNALEMENTS_PAR_ADRESSE } from "@/lib/securite/limites";
import { and, count, desc, eq, gt, isNotNull, isNull } from "drizzle-orm";
import { questionSignalement, soloSession } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { partiePourJoueur } from "@/lib/multi/salle";
import {
  estIdentifiant,
  estModeDeSignalement,
  type ModeDeSignalement,
  normaliserRaison,
  SIGNALEMENTS_PAR_JOUR,
} from "@/lib/signalements/regles";

/**
 * Les signalements, côté serveur.
 *
 * Chaque écriture est bornée à ce qu'une personne peut dire d'elle-même : elle
 * signale sous son nom, retire ses signalements, écrit ses raisons. Seul le
 * mode debug lit l'ensemble et marque un signalement traité — la garde est
 * dans les actions (app/signalements/actions.ts), ici on ne fait qu'écrire.
 */

/**
 * La partie est-elle à cette personne, et la question y a-t-elle été posée ?
 *
 * Sans cette garde, un signalement ne demandait qu'un identifiant de partie au
 * bon format et une question qui existe : chaque identifiant inventé faisait
 * une ligne de plus, et deux mille signalements fabriqués suffisaient à faire
 * sortir les vrais de la liste de l'équipe, qui n'en lit que les deux mille
 * derniers.
 */
async function questionDeSaPartie(
  username: string,
  mode: ModeDeSignalement,
  partieId: string,
  questionId: string,
): Promise<boolean> {
  const db = getDuelDb();
  if (mode === "solo") {
    const seance = await db
      .select({ questionIds: soloSession.questionIds })
      .from(soloSession)
      .where(and(eq(soloSession.id, partieId), eq(soloSession.username, username)))
      .get();
    return seance?.questionIds.includes(questionId) ?? false;
  }
  return (await partiePourJoueur(db, partieId, username))?.partie.questionIds.includes(questionId) ?? false;
}

/**
 * Signale une question. Idempotent : un second signalement de la même
 * question dans la même partie ne fait rien de plus.
 *
 * La question doit exister — sans quoi n'importe quelle chaîne ferait une
 * ligne au journal de l'équipe —, avoir été posée dans une partie de cette
 * personne, et la journée a un plafond.
 */
export async function signalerQuestion(
  username: string,
  questionId: unknown,
  mode: unknown,
  partieId: unknown,
  /** L'adresse de qui signale (adresseDe) : null en local, où rien ne se compte. */
  adresse: string | null = null,
): Promise<boolean> {
  if (!estIdentifiant(questionId) || !estIdentifiant(partieId) || !estModeDeSignalement(mode)) return false;
  if (!(await getQuestionsByIds([questionId])).has(questionId)) return false;
  if (!(await questionDeSaPartie(username, mode, partieId, questionId))) return false;
  const duJour = await getDuelDb()
    .select({ n: count() })
    .from(questionSignalement)
    .where(and(eq(questionSignalement.username, username), gt(questionSignalement.createdAt, new Date(Date.now() - 24 * 3600_000))))
    .get();
  if ((duJour?.n ?? 0) >= SIGNALEMENTS_PAR_JOUR) return false;
  // Et par adresse, toutes identités confondues — une identité de
  // démonstration naît à chaque connexion. Chaque signalement y prend sa
  // place, même retiré ensuite : signaler et retirer en boucle s'arrête aussi
  // (audit du 1er décembre 2026).
  if (adresse && !(await reserverUnEssai(getDuelDb(), `signalement:ip:${adresse}`, SIGNALEMENTS_PAR_ADRESSE)).accepte) return false;
  await getDuelDb()
    .insert(questionSignalement)
    .values({ username, questionId, mode, partieId })
    .onConflictDoNothing()
    .run();
  return true;
}

/** Retire un signalement — changer d'avis pendant la partie est permis. */
export async function retirerSignalement(username: string, questionId: unknown, partieId: unknown): Promise<void> {
  if (!estIdentifiant(questionId) || !estIdentifiant(partieId)) return;
  await getDuelDb()
    .delete(questionSignalement)
    .where(
      and(
        eq(questionSignalement.username, username),
        eq(questionSignalement.questionId, questionId),
        eq(questionSignalement.partieId, partieId),
      ),
    )
    .run();
}

export interface MonSignalement {
  questionId: string;
  enonce: string;
  raison: string | null;
}

/** Ce que cette personne a signalé dans cette partie, dans l'ordre où elle l'a fait. */
export async function mesSignalements(username: string, partieId: unknown): Promise<MonSignalement[]> {
  if (!estIdentifiant(partieId)) return [];
  const lignes = await getDuelDb()
    .select()
    .from(questionSignalement)
    .where(and(eq(questionSignalement.username, username), eq(questionSignalement.partieId, partieId)))
    .orderBy(questionSignalement.id)
    .all();
  const questions = await getQuestionsByIds(lignes.map((l) => l.questionId));
  return lignes.map((l) => ({
    questionId: l.questionId,
    enonce: questions.get(l.questionId)?.question ?? "(question introuvable)",
    raison: l.raison,
  }));
}

/**
 * Écrit les raisons de fin de partie. Seulement sur des signalements qui
 * existent et qui sont à cette personne : écrire une raison ne signale rien.
 */
export async function expliquerSignalements(
  username: string,
  partieId: unknown,
  raisons: unknown,
): Promise<void> {
  if (!estIdentifiant(partieId) || !Array.isArray(raisons)) return;
  const db = getDuelDb();
  let premiere: string | null = null;
  for (const r of raisons.slice(0, 100)) {
    if (!r || typeof r !== "object" || !estIdentifiant((r as { questionId?: unknown }).questionId)) continue;
    const raison = normaliserRaison((r as { raison?: unknown }).raison);
    premiere ??= raison;
    await db
      .update(questionSignalement)
      .set({ raison })
      .where(
        and(
          eq(questionSignalement.username, username),
          eq(questionSignalement.partieId, partieId),
          eq(questionSignalement.questionId, (r as { questionId: string }).questionId),
        ),
      )
      .run();
  }
  // Un signalement ne compte qu'avec sa raison : c'est elle qui sonne.
  if (premiere) await alerterNouveau("signalement", compterQuestionsATraiter, premiere);
}

export interface QuestionSignalee {
  questionId: string;
  enonce: string;
  reponse: string;
  /** Le plus récent d'abord. */
  signalements: { id: number; username: string; mode: string; raison: string | null; createdAt: Date }[];
  traitee: boolean;
}

/**
 * Pour le mode debug : les questions signalées, regroupées, les plus
 * récemment signalées d'abord. Une question signalée par trois personnes est
 * UNE question à corriger, pas trois lignes à lire.
 *
 * Traitée quand tous ses signalements le sont : un nouveau signalement après
 * correction la rouvre, et c'est ce qu'on veut — la correction n'a pas suffi.
 */
export async function listerQuestionsSignalees(options: { traitees: boolean }, limite = 60): Promise<QuestionSignalee[]> {
  // Sans raison, ce n'est pas un signalement transmis : rien à lire pour l'équipe (lib/signalements/regles.ts).
  const lignes = await getDuelDb().select().from(questionSignalement).where(isNotNull(questionSignalement.raison)).orderBy(desc(questionSignalement.id)).limit(2_000).all();
  const parQuestion = new Map<string, typeof lignes>();
  for (const l of lignes) parQuestion.set(l.questionId, [...(parQuestion.get(l.questionId) ?? []), l]);

  const retenues = [...parQuestion.entries()]
    .map(([questionId, ls]) => ({ questionId, ls, traitee: ls.every((l) => l.traiteLe !== null) }))
    .filter((q) => q.traitee === options.traitees)
    .slice(0, limite);
  const questions = await getQuestionsByIds(retenues.map((q) => q.questionId));

  return retenues.map(({ questionId, ls, traitee }) => ({
    questionId,
    enonce: questions.get(questionId)?.question ?? "(question introuvable — supprimée de la base de questions ?)",
    reponse: questions.get(questionId)?.answer ?? "—",
    signalements: ls.map((l) => ({ id: l.id, username: l.username, mode: l.mode, raison: l.raison, createdAt: l.createdAt })),
    traitee,
  }));
}

/** Combien de questions attendent qu'on les lise — la pastille de l'onglet. */
export async function compterQuestionsATraiter(): Promise<number> {
  const lignes = await getDuelDb()
    .selectDistinct({ questionId: questionSignalement.questionId })
    .from(questionSignalement)
    .where(and(isNull(questionSignalement.traiteLe), isNotNull(questionSignalement.raison)))
    .all();
  return lignes.length;
}

/** Marque tous les signalements d'une question traités — ou les rouvre. */
export async function marquerQuestionTraitee(questionId: unknown, traitee: boolean): Promise<void> {
  if (!estIdentifiant(questionId)) return;
  await getDuelDb()
    .update(questionSignalement)
    .set({ traiteLe: traitee ? new Date() : null })
    .where(eq(questionSignalement.questionId, questionId))
    .run();
}
