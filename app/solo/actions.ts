"use server";

import { redirect } from "next/navigation";
import { getSessionUsername } from "@/lib/auth/session";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  abandonnerSolo,
  creerSeance,
  engagerSolo,
  lireSeance,
  repondreSolo,
  suivanteSolo,
} from "@/lib/solo/queries";

/**
 * Les gestes d'une séance d'entraînement.
 *
 * Chacune vérifie la session : une action serveur est une adresse comme une
 * autre, et une séance n'appartient qu'à qui la joue — c'est ce que la clause
 * sur `username` garantit en aval, dans lib/solo/queries.ts.
 */
async function joueur(): Promise<string> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Aucune session ouverte.");
  return username;
}

export async function creerSeanceAction(options: { count: number; theme: string | null }) {
  const { id } = await creerSeance(await joueur(), options);
  redirect(`/solo/${id}`);
}

export async function repondreSoloAction(id: string, questionId: string, choice: string, annonceMs?: number) {
  await repondreSolo(id, await joueur(), questionId, choice, annonceMs);
  return lireSeance(id, await joueur());
}

export async function engagerSoloAction(id: string, questionId: string, confidence: Confidence, annonceMs?: number) {
  await engagerSolo(id, await joueur(), questionId, confidence, annonceMs);
  return lireSeance(id, await joueur());
}

export async function suivanteSoloAction(id: string) {
  await suivanteSolo(id, await joueur());
  return lireSeance(id, await joueur());
}

export async function abandonnerSoloAction(id: string) {
  await abandonnerSolo(id, await joueur());
  redirect(`/solo/${id}/recap`);
}

export async function relireSeanceAction(id: string) {
  return lireSeance(id, await joueur());
}
