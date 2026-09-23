import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { etatPartieMatchPourLecteur } from "@/lib/multi/match";

/**
 * Sondée chaque seconde par la salle des Playoffs à plusieurs — voir
 * getPartieMatchState dans lib/multi/match.ts, qui arbitre aussi l'avancée
 * des manches.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const lu = await etatPartieMatchPourLecteur(id, username);
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu.etat);
}
