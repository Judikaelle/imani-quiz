import { and, eq, isNull } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession } from "@/lib/db/schema";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { nextWholeSecond } from "@/lib/duel/chrono";
import { getDuelDb } from "@/lib/duel/db";
import { duelForParticipant } from "@/lib/duel/participation";

/**
 * Le projecteur, une fois la partie finie : qui le lance, qui le fait avancer,
 * et qui peut couper court.
 *
 * Tout y est partagé — les deux écrans déroulent la même chose au même
 * instant — ce qui explique que chaque geste ait sa règle propre : donner le
 * rythme appartient à l'hôte, filer au récapitulatif se décide à deux.
 */

export async function startDuelReveal(duelId: string, username: string) {
  const db = getDuelDb();
  if (!(await duelForParticipant(db, duelId, username))) return;
  await db
    .update(duelSession)
    .set({ revealStartedAt: nextWholeSecond() })
    .where(and(eq(duelSession.id, duelId), isNull(duelSession.revealStartedAt)))
    .run();
}

export type RevealVote = "suite" | "recap";

/**
 * Ce qu'un joueur demande pour la suite du projecteur.
 *
 * Deux gestes, deux règles, parce qu'ils n'engagent pas la même chose.
 *
 * **Passer à la question suivante** appartient à celui qui a créé la partie.
 * Quelqu'un doit donner le rythme d'une séance qu'on regarde à deux, et
 * demander l'accord des deux à chaque carte transformait un projecteur en
 * négociation. C'est l'hôte, parce que c'est lui qui a lancé la partie.
 *
 * **Filer au récapitulatif** reste une décision commune : elle escamote ce que
 * l'autre n'a peut-être pas fini de lire, et ne se rattrape pas.
 *
 * Le vote se résout sans attendre le prochain sondage : contre le bot, la
 * partie n'attend personne, et la fenêtre d'attente n'apparaît pas.
 */
export async function voteDuelReveal(duelId: string, username: string, vote: RevealVote) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "finished") return;

  if (vote === "suite") {
    if (session.hostUsername !== username) return;
    await db
      .update(duelSession)
      .set({
        revealIndex: Math.min(session.revealIndex + 1, session.questionIds.length),
        revealStartedAt: nextWholeSecond(),
        hostRevealVote: null,
        guestRevealVote: null,
      })
      .where(and(eq(duelSession.id, duelId), eq(duelSession.revealIndex, session.revealIndex)))
      .run();
    return;
  }

  const mien = session.hostUsername === username ? "hostRevealVote" : "guestRevealVote";
  await db
    .update(duelSession)
    .set({ [mien]: vote })
    .where(and(eq(duelSession.id, duelId), eq(duelSession.revealIndex, session.revealIndex)))
    .run();
  const relu = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (relu) await resoudreVoteReveal(db, relu);
}

/**
 * File au récapitulatif quand les deux joueurs le demandent.
 *
 * Le bot n'a pas d'avis : il suit celui d'en face. La garde sur revealIndex
 * fait que deux appels simultanés ne sautent qu'une fois.
 */
async function resoudreVoteReveal(
  db: DrizzleDb,
  session: typeof duelSession.$inferSelect,
): Promise<void> {
  if (session.status !== "finished") return;
  const hote = session.hostRevealVote;
  const invite = session.guestUsername === DUEL_BOT_USERNAME ? (hote ?? null) : session.guestRevealVote;
  if (hote !== "recap" || invite !== "recap") return;

  await db
    .update(duelSession)
    .set({
      revealIndex: session.questionIds.length,
      revealStartedAt: nextWholeSecond(),
      hostRevealVote: null,
      guestRevealVote: null,
    })
    .where(and(eq(duelSession.id, session.id), eq(duelSession.revealIndex, session.revealIndex)))
    .run();
}

/**
 * Jumps the current question's reveal straight to its end, for both players.
 *
 * Done by backdating the shared start rather than by a per-client flag: the
 * beats are all derived from that one timestamp, so moving it is the only
 * thing needed, and skipping stays as synchronised as playing.
 *
 * C'est aussi ce qui oblige à borner : le départ est partagé, donc un nombre
 * fabriqué ne dérègle pas l'écran de qui l'envoie, mais celui d'en face. Un
 * saut négatif postait le départ dans le futur et figeait le projecteur chez
 * l'autre — à côté de `voteDuelReveal`, où le rythme est réservé à l'hôte
 * précisément pour que personne ne l'impose, la porte était grande ouverte.
 */
/** Au-delà, ce n'est plus un saut de temps mais une date arbitraire : le projecteur d'une question dure moins d'une minute. */
export const SAUT_REVEAL_MAX_MS = 10 * 60_000;

export async function skipDuelRevealBeats(duelId: string, username: string, totalBeatMs: number) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  // Il n'y a de temps à sauter que pendant le projecteur, qui n'existe qu'une
  // fois la partie finie.
  if (!session || session.status !== "finished") return;
  if (!Number.isFinite(totalBeatMs)) return;
  const saut = Math.min(Math.max(0, Math.round(totalBeatMs)), SAUT_REVEAL_MAX_MS);
  await db
    .update(duelSession)
    .set({ revealStartedAt: new Date(Date.now() - saut) })
    .where(eq(duelSession.id, duelId))
    .run();
}

