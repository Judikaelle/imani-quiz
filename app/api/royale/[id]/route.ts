import { NextResponse } from "next/server";
import { getSessionUsername } from "@/lib/auth/session";
import { langueDeLaRequete } from "@/lib/i18n/serveur";
import { etatDePartiePourLecteur } from "@/lib/multi/etat";
import { lireResolution, type ReponseDeRoyale, tourDemande } from "@/lib/multi/resolution";

/**
 * Le sondage d'un Battle Royale — aux charnières, pas chaque seconde.
 *
 * `?tour=n` demande la résolution du tour n : ce qui s'est passé, et la
 * question suivante avec. Sans `tour`, l'état vivant — le salon, une
 * reconnexion, le retour d'un onglet gelé.
 *
 * Une route à part de /api/multi/[id], qui appelle etatDePartiePourLecteur à
 * chaque coup et arbitre donc pour tout le monde : c'est exactement ce qu'on
 * retire aux quarante-neuf non-meneurs. Ici, seul qui y a droit arbitre — voir
 * lireResolution.
 *
 * Un 404 sur le chemin `?tour=n` ne dit pas toujours que la partie a
 * disparu : lireResolution rend aussi introuvable quand une partie encore
 * vivante a perdu la ligne de contenu de sa question suivante — la base de
 * contenu appartient à Hyphe, elle se lit seulement, et elle peut changer
 * sous nos pieds. L'écran qui s'y branche doit y lire une invitation à
 * retenter, pas une sortie de partie : sinon une seule ligne disparue
 * éjecterait cinquante joueurs pour une erreur qui n'est pas la leur.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const username = await getSessionUsername();
  if (!username) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const langue = await langueDeLaRequete();
  const demande = tourDemande(new URL(request.url).searchParams.get("tour"));
  if (demande.quoi === "invalide") return NextResponse.json({ error: "bad_request" }, { status: 400 });

  if (demande.quoi === "etat") {
    const lu = await etatDePartiePourLecteur(id, username, { langue });
    if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    // Annotée, et c'est le seul filet possible ici : une route ne se teste pas
    // sans monter un serveur. `ReponseDeRoyale` est le type que l'écran reçoit
    // — une forme rendue ici et absente de là-bas serait une branche qu'aucun
    // `switch` ne traite, donc un délai de sondage `NaN` ramené à huit secondes
    // en silence (voir prochainDelaiDeRoyalePourCharge).
    const etat: ReponseDeRoyale = { quoi: "etat", etat: lu.etat };
    return NextResponse.json(etat);
  }

  const lu: ReponseDeRoyale = await lireResolution(id, username, demande.tour, langue);
  if (lu.quoi === "introuvable") return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (lu.quoi === "interdit") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  return NextResponse.json(lu);
}
