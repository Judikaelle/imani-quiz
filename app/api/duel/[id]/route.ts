import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { etatPourLecteur } from "@/lib/duel/queries";

/**
 * Sondée chaque seconde par la salle — voir getDuelState dans
 * lib/duel/queries.ts, qui arbitre aussi l'avancement des questions.
 *
 * `?resultats=1` ajoute le détail de fin de partie : les questions avec leur
 * solution, le barème, le détail par question. C'est 91 % du poids de l'état,
 * et cela ne change plus une fois la partie finie — la salle le réclame une
 * fois et le garde, au lieu de le recevoir à chaque seconde.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const avecResultats = new URL(request.url).searchParams.get("resultats") === "1";
  // La participation se vérifie AVANT le travail : l'état entier se calculait
  // puis le 403 tombait, si bien qu'un connecté étranger au duel faisait
  // charger les questions des autres et rejouer leur barème à chaque appel.
  // Voir etatPourLecteur.
  const lu = await etatPourLecteur(id, username, { avecResultats });
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu.etat);
}
