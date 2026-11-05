"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { nouveautesDe } from "@/lib/album/catalogue";
import { lireAutocollantsGagnes } from "@/lib/album/lire";
import { envoyerMesStats } from "@/lib/stats/envoi";

/**
 * Range la partie finie dans les statistiques de quiz de Hyphe.
 *
 * Le navigateur ne dit plus que « cette partie est finie » : il envoyait
 * jusqu'ici la liste de ses réponses, bonnes réponses comprises, et le
 * serveur l'écrivait telle quelle — à chaque réouverture de l'écran de fin.
 * C'est maintenant le serveur qui relit les réponses corrigées, une seule
 * fois par joueur et par partie. Voir lib/stats/envoi.ts.
 */
export async function enregistrerMesStatsAction(partieId: string) {
  const username = await getSessionUsername();
  if (!username || typeof partieId !== "string") return null;
  return envoyerMesStats(partieId, username);
}

/**
 * Ce qu'une partie a ajouté à l'album de qui la regarde, et ce qui y était
 * nouveau — le bandeau du classement (components/album/bandeau-de-l-album.tsx).
 */
export async function nouveautesDeLAlbumAction(partieId: string) {
  const username = await getSessionUsername();
  if (!username) return [];
  return nouveautesDe(await lireAutocollantsGagnes(username), partieId);
}
