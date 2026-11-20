"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { nouveautesDe } from "@/lib/album/catalogue";
import { lireAutocollantsGagnes } from "@/lib/album/lire";

/**
 * Ce qu'une partie a ajouté à l'album de qui la regarde, et ce qui y était
 * nouveau — le bandeau du classement (components/album/bandeau-de-l-album.tsx).
 */
export async function nouveautesDeLAlbumAction(partieId: string) {
  const username = await getSessionUsername();
  if (!username) return [];
  return nouveautesDe(await lireAutocollantsGagnes(username), partieId);
}
