"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionToken, findUser, SESSION_COOKIE_NAME, verifyPassword } from "@/lib/auth/session";

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // matches SESSION_TTL_MS in lib/auth/session.ts

export async function login(username: string, password: string, next: string) {
  const user = findUser(username);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "Identifiant ou mot de passe incorrect." };
  }

  const jar = await cookies();
  jar.set(SESSION_COOKIE_NAME, createSessionToken(user.username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  redirect(next.startsWith("/") ? next : "/");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE_NAME);
  redirect("/login");
}
