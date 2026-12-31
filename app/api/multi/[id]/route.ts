import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { etatDePartiePourLecteur } from "@/lib/multi/etat";

/**
 * Sondée chaque seconde par la salle d'une partie à plusieurs — et, sur le
 * sondage de celui qui arbitre, fait tourner les questions. Voir
 * etatDePartiePourLecteur.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  // `?resultats=1` : le classement et le récapitulatif, demandés une fois la
  // partie finie — voir lireEtatDePartie.
  const avecResultats = new URL(request.url).searchParams.get("resultats") === "1";
  const lu = await etatDePartiePourLecteur(id, username, { avecResultats, langue: await langueDeLaRequete() });
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu.etat);
}
