"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifierConnexion, verifierInvite } from "@/lib/auth/connexion";
import { DEMO_LOGIN_USERNAME, makeDemoIdentity } from "@/lib/auth/demo";
import { cheminDeRetour } from "@/lib/auth/retour";
import { createSessionToken, dureeDeSessionMs, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { adresseDe } from "@/lib/securite/limites";

export async function login(username: string, password: string, next: string, displayName?: string) {
  // Le mot de passe, la limite d'essais et le prénom d'invité se décident
  // dans lib/auth/connexion.ts, où un test peut les éprouver ; ici, on ne fait
  // que poser le cookie.
  const verdict = await verifierConnexion({
    identifiant: username,
    motDePasse: password,
    adresse: adresseDe(await headers()),
    prenom: displayName,
  });
  if (!verdict.ok) return { error: verdict.erreur };

  // "demo" is one password shared by everyone testing the app, but the duel
  // engine identifies players by their exact username — so this mints a
  // unique per-session identity from the chosen display name instead of
  // using "demo" literally. See lib/auth/demo.ts.
  const sessionUsername =
    verdict.compte.username === DEMO_LOGIN_USERNAME ? makeDemoIdentity((displayName ?? "").trim()) : verdict.compte.username;
  await ouvrirLaSession(sessionUsername, next);
}

/** Jouer sans compte : un pseudo, et la même session d'invité — voir verifierInvite. */
export async function entrerSansCompte(pseudo: string, next: string) {
  const verdict = verifierInvite(pseudo);
  if (!verdict.ok) return { error: verdict.erreur };
  await ouvrirLaSession(makeDemoIdentity(pseudo.trim()), next);
}

async function ouvrirLaSession(sessionUsername: string, next: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, createSessionToken(sessionUsername), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Le cookie vit ce que vit la session : une semaine pour un invité.
    maxAge: Math.floor(dureeDeSessionMs(sessionUsername) / 1000),
  });

  redirect(cheminDeRetour(next));
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}
