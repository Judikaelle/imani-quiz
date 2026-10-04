"use server";

import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { adresseDe } from "@/lib/securite/limites";
import { refusDeCreation } from "@/lib/securite/quota";
import {
  abandonDuelMatch,
  createDuelMatch,
  type CreateDuelMatchOptions,
  joinDuelMatch,
  type JoinDuelMatchResult,
  joinLatestDuelMatch,
} from "@/lib/duel/match";

async function requireUsername(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return username;
}

export async function createDuelMatchAction(options: CreateDuelMatchOptions) {
  const username = await requireUsername();
  // Voir lib/securite/quota.ts : un refus que l'écran affiche tel quel.
  const refus = await refusDeCreation(username, adresseDe(await headers()));
  if (refus) return { refus };
  return createDuelMatch(username, options);
}

export async function joinDuelMatchAction(code: string): Promise<JoinDuelMatchResult> {
  const username = await requireUsername();
  return joinDuelMatch(code, username);
}

export async function joinLatestDuelMatchAction(): Promise<JoinDuelMatchResult> {
  const username = await requireUsername();
  return joinLatestDuelMatch(username);
}

export async function abandonDuelMatchAction(matchId: string) {
  const username = await requireUsername();
  await abandonDuelMatch(matchId, username);
}
