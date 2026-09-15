import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { etatDuMatchPourLecteur } from "@/lib/duel/match";

/** Polled by the match room's client component every 1s — see lib/duel/match.ts's getDuelMatchState docstring for how it also referees round advancement. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  // La participation se vérifie AVANT le travail : l'état entier — toutes les
  // manches, toutes leurs notes — se calculait puis le 403 tombait. Voir
  // etatDuMatchPourLecteur.
  const lu = await etatDuMatchPourLecteur(id, username);
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu.etat);
}
