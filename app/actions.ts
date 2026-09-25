"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { envoyerMesStats, type GenreDePartie } from "@/lib/stats/envoi";

/**
 * Range la partie finie dans les statistiques de quiz de Hyphe.
 *
 * Le navigateur ne dit plus que « cette partie est finie » : il envoyait
 * jusqu'ici la liste de ses réponses, bonnes réponses comprises, et le
 * serveur l'écrivait telle quelle — à chaque réouverture de l'écran de fin.
 * C'est maintenant le serveur qui relit les réponses corrigées, une seule
 * fois par joueur et par partie. Voir lib/stats/envoi.ts.
 */
export async function enregistrerMesStatsAction(genre: GenreDePartie, partieId: string) {
  const username = await getSessionUsername();
  if (!username || (genre !== "duel" && genre !== "partie")) return null;
  return envoyerMesStats(genre, partieId, username);
}
