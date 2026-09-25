"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_LOGIN_USERNAME, makeDemoIdentity } from "@/lib/auth/demo";
import { cheminDeRetour } from "@/lib/auth/retour";
import { createSessionToken, findUser, SESSION_COOKIE_NAME, verifyPassword } from "@/lib/auth/session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // matches SESSION_TTL_MS in lib/auth/session.ts

export async function login(username: string, password: string, next: string, displayName?: string) {
  const user = findUser(username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Identifiant ou mot de passe incorrect." };
  }

  // "demo" is one password shared by everyone testing the app, but the duel
  // engine identifies players by their exact username — so this mints a
  // unique per-session identity from the chosen display name instead of
  // using "demo" literally. See lib/auth/demo.ts.
  let sessionUsername = user.username;
  if (user.username === DEMO_LOGIN_USERNAME) {
    const name = (displayName ?? "").trim();
    if (!name) return { error: "Choisis un prénom à afficher." };
    sessionUsername = makeDemoIdentity(name);
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, createSessionToken(sessionUsername), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  redirect(cheminDeRetour(next));
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}
