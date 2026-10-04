"use server";

import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  abandonDuel,
  type RevealVote,
  createDuel,
  type CreateDuelOptions,
  joinDuel,
  joinLatestDuel,
  setDuelAvatar,
  setDuelConfidence,
  setDuelReady,
  skipDuelRevealBeats,
  startDuelReveal,
  submitDuelAnswer,
  voteDuelReveal,
  type JoinDuelResult,
} from "@/lib/duel/queries";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function createDuelAction(options?: CreateDuelOptions) {
  const username = await requireUsername();
  // Voir lib/securite/quota.ts : un refus que l'écran affiche tel quel.
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  return createDuel(username, options);
}

export async function joinDuelAction(code: string): Promise<JoinDuelResult> {
  const username = await requireUsername();
  return joinDuel(code, username);
}

export async function setDuelAvatarAction(duelId: string, avatarId: string) {
  const username = await requireUsername();
  await setDuelAvatar(duelId, username, avatarId);
}

export async function setDuelReadyAction(duelId: string) {
  const username = await requireUsername();
  await setDuelReady(duelId, username);
}

export async function joinLatestDuelAction(): Promise<JoinDuelResult> {
  const username = await requireUsername();
  return joinLatestDuel(username);
}

// Only the choice crosses the wire: submitDuelAnswer grades it and times it
// against the server's own clock.
export async function submitDuelAnswerAction(
  duelId: string,
  questionId: string,
  choice: string,
  /** Le temps mesuré par le navigateur, borné côté serveur — voir tempsRetenu. */
  annonceMs?: number,
) {
  const username = await requireUsername();
  await submitDuelAnswer(duelId, username, questionId, choice, annonceMs);
}

export async function startDuelRevealAction(duelId: string, tempo?: string) {
  const username = await requireUsername();
  // Le rythme du projecteur part avec son départ : celui qui lance donne la
  // cadence, et elle vaut pour les deux écrans. Validée côté serveur.
  await startDuelReveal(duelId, username, tempo);
}

export async function voteDuelRevealAction(duelId: string, vote: RevealVote) {
  const username = await requireUsername();
  await voteDuelReveal(duelId, username, vote);
}

export async function skipDuelRevealBeatsAction(duelId: string, totalBeatMs: number) {
  const username = await requireUsername();
  await skipDuelRevealBeats(duelId, username, totalBeatMs);
}

export async function setDuelConfidenceAction(
  duelId: string,
  questionId: string,
  confidence: Confidence,
  annonceMs?: number,
) {
  const username = await requireUsername();
  await setDuelConfidence(duelId, username, questionId, confidence, annonceMs);
}

export async function abandonDuelAction(duelId: string) {
  const username = await requireUsername();
  await abandonDuel(duelId, username);
}
