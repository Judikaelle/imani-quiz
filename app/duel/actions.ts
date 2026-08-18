"use server";

import { getSessionUsername } from "@/lib/auth/session";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  abandonDuel,
  advanceDuelReveal,
  createDuel,
  type CreateDuelOptions,
  joinDuel,
  joinLatestDuel,
  setDuelConfidence,
  setDuelReady,
  skipDuelRevealBeats,
  startDuelReveal,
  submitDuelAnswer,
  type JoinDuelResult,
} from "@/lib/duel/queries";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Non connecté");
  return username;
}

export async function createDuelAction(options?: CreateDuelOptions) {
  const username = await requireUsername();
  return createDuel(username, options);
}

export async function joinDuelAction(code: string): Promise<JoinDuelResult> {
  const username = await requireUsername();
  return joinDuel(code, username);
}

export async function setDuelReadyAction(duelId: string) {
  const username = await requireUsername();
  await setDuelReady(duelId, username);
}

export async function joinLatestDuelAction(): Promise<JoinDuelResult> {
  const username = await requireUsername();
  return joinLatestDuel(username);
}

export async function submitDuelAnswerAction(
  duelId: string,
  questionId: string,
  correct: boolean,
  choice: string,
  answeredAtMs: number,
) {
  const username = await requireUsername();
  await submitDuelAnswer(duelId, username, questionId, correct, choice, answeredAtMs);
}

export async function startDuelRevealAction(duelId: string) {
  await requireUsername();
  await startDuelReveal(duelId);
}

export async function advanceDuelRevealAction(duelId: string, from: number) {
  await requireUsername();
  await advanceDuelReveal(duelId, from);
}

export async function skipDuelRevealBeatsAction(duelId: string, totalBeatMs: number) {
  await requireUsername();
  await skipDuelRevealBeats(duelId, totalBeatMs);
}

export async function setDuelConfidenceAction(duelId: string, questionId: string, confidence: Confidence) {
  const username = await requireUsername();
  await setDuelConfidence(duelId, username, questionId, confidence);
}

export async function abandonDuelAction(duelId: string) {
  await requireUsername();
  await abandonDuel(duelId);
}
