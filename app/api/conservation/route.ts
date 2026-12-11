import { NextResponse } from "next/server";
import { createClient } from "@libsql/client";
import { appliquerLaConservation } from "@/lib/db/conservation";

/**
 * Les durées de conservation, tenues chaque nuit par le cron de Vercel
 * (vercel.json) — voir lib/db/conservation.ts.
 *
 * Hors du proxy, sans session : Vercel l'appelle avec
 * `Authorization: Bearer $CRON_SECRET`, et rien d'autre n'entre. Sans la
 * variable, la route refuse tout : elle ne s'ouvre jamais par oubli.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  // La base de jeu seule : sans elle, on ne retombe pas sur la base de questions.
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) return NextResponse.json({ ok: false, erreur: "TURSO_DUEL_DATABASE_URL manquante" }, { status: 500 });
  const bilan = await appliquerLaConservation(createClient({ url, authToken: process.env.TURSO_DUEL_AUTH_TOKEN }));
  return NextResponse.json({ ok: true, ...bilan }, { headers: { "cache-control": "no-store" } });
}
