"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getSessionUsername } from "@/lib/auth/session";
import { VERSION } from "@/lib/changelog";
import { peutDebugger } from "@/lib/debug/acces";
import type { Envoi } from "@/lib/retours/regles";
import { envoyerRetour, marquerRetour } from "@/lib/retours/retours";
import { adresseDe } from "@/lib/securite/limites";

/** Un retour, depuis n'importe quel écran : la session signe si elle existe (lib/retours/retours.ts). */
export async function envoyerRetourAction(message: unknown, page: unknown, pseudo: unknown, langue: unknown, garde: unknown): Promise<Envoi> {
  const [username, entetes] = await Promise.all([getSessionUsername(), headers()]);
  return envoyerRetour({ username, pseudo, message, page, langue, version: VERSION, adresse: adresseDe(entetes), garde });
}

export async function marquerRetourAction(id: unknown, traite: boolean): Promise<void> {
  if (!peutDebugger(await getSessionUsername())) throw new Error("Réservé au mode debug.");
  await marquerRetour(id, traite === true);
  revalidatePath("/debug");
}
