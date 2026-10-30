/**
 * Où renvoyer qui ouvre une salle de partie à plusieurs — null s'il est à sa
 * place.
 *
 * La page de la royale vérifiait l'appartenance et le mode ; celle du
 * Multijoueur, rien. Un code de royale tapé dans « Rejoindre » du Multijoueur
 * ouvrait donc /multi/<id>, et l'écran du Multijoueur se dessinait par-dessus
 * une royale. Et un compte étranger à la salle y attendait pour toujours : le
 * sondage refuse (403) sans que l'écran le lise. Une seule règle pour les deux
 * pages, testée ici, plutôt que deux copies dont une manquait.
 *
 * Ne dit pas lequel des deux cas renvoie un inconnu à l'écran du mode : savoir
 * qu'une salle existe le renseignerait.
 */
export type EcranDeSalle = "multi" | "royale";

export function redirectionDeSalle(
  lue: { partie: { modeDeJeu: string } } | null,
  ecran: EcranDeSalle,
  id: string,
): string | null {
  // Jouer, et non l'écran du mode : /multi et /royale ouvrent un salon depuis
  // le 30 octobre 2026, et un inconnu à la porte n'en demandait pas.
  if (!lue) return "/jouer";
  const sienne: EcranDeSalle = lue.partie.modeDeJeu === "royale" ? "royale" : "multi";
  return sienne === ecran ? null : `/${sienne}/${id}`;
}
