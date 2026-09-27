"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { rejoindreDernierePartie, rejoindrePartie, type RejoindrePartieResult } from "@/lib/multi/salle";

/**
 * La seule action que le Battle Royale ne pouvait pas emprunter au Multijoueur.
 *
 * Tout le reste passe par `app/multi/actions.ts` tel quel — la création accepte
 * déjà `mode: "royale"`, et rejoindre par code cherche la salle par son code,
 * quel que soit son mode. **Rejoindre SANS code, non** :
 * `rejoindrePartieAction` appelle `rejoindreDernierePartie(username)`, dont le
 * mode par défaut est `classique`. Quelqu'un qui cliquait « Rejoindre » sans
 * code sur l'écran de royale se serait donc assis dans une partie à plusieurs,
 * pour être renvoyé vers `/multi/<id>` par la garde de mode de l'écran de
 * salle — un aller-retour muet vers un autre mode que celui demandé.
 *
 * Le paramètre `mode` de `rejoindreDernierePartie` existe pour cet appel-ci :
 * il a été ajouté pour que « la recherche de la dernière salle ouverte regarde
 * le mode de jeu ». C'est ici qu'il sert.
 */
export async function rejoindreRoyaleAction(code: string): Promise<RejoindrePartieResult> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return code.trim() ? rejoindrePartie(code, username) : rejoindreDernierePartie(username, "royale");
}
