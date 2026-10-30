"use server";

import { getSessionUsername } from "@/lib/auth/session";
import { rejoindreAuCode, type Rejoint, versLaPartie } from "@/lib/multi/rejoindre";
import { rejoindreDernierePartie } from "@/lib/multi/salle";

/**
 * La seule action que le Battle Royale ne pouvait pas emprunter au Multijoueur.
 *
 * Tout le reste passe par `app/multi/actions.ts` tel quel — la création accepte
 * déjà `mode: "royale"`, et rejoindre par code cherche la table par son code,
 * quel que soit son mode, Playoffs compris (lib/multi/rejoindre.ts).
 * **Rejoindre SANS code, non** :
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
export async function rejoindreRoyaleAction(code: string): Promise<Rejoint> {
  const username = await getSessionUsername();
  if (!username) throw new Error("Connexion requise");
  return code.trim() ? rejoindreAuCode(code, username) : versLaPartie(await rejoindreDernierePartie(username, "royale"), "royale");
}
