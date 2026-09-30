/**
 * L'attente, hors React : quand elle se voit, quand elle continue d'un écran à
 * l'autre, et comment elle finit.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ELLE RÉPARE
 * ---------------------------------------------------------------------------
 * « Chargement » n'était pas fluide, et il y avait de quoi. Mesuré en ouvrant
 * une partie de Multijoueur : le mot du chargement de la route (loading.tsx)
 * était remplacé, à l'arrivée de la page, par celui de la page elle-même, qui
 * attendait encore sa première réponse du serveur. Deux éléments, deux
 * animations : le mot s'effaçait un quart de seconde, puis ses lettres
 * retombaient une à une — il se rechargeait à la moitié. Le décor, monté par
 * chaque écran, repartait lui aussi de zéro, et ses taches sautaient. Et la
 * fin était une coupe franche.
 *
 * Trois gestes, donc. Un écran d'attente qui en remplace un autre REPREND son
 * horloge (`reprendLAttente`) ; le décor garde la sienne d'un écran à l'autre ;
 * et une attente qui s'est vue finit sous un voile latéral (`finDeLAttente`),
 * qui couvre l'écran, le laisse changer dessous, et repart de l'autre côté.
 *
 * Tout ce qui décide vit ici et se teste ; le mouvement se regarde.
 */

/**
 * Le temps au bout duquel l'attente apparaît. Un chargement plus court ne
 * produit rien du tout, plutôt qu'un éclair aussitôt disparu.
 *
 * Écrit aussi dans la feuille de style (`.duel-load`) : un test garde les deux
 * égaux.
 */
export const APPARITION_MS = 250;

/**
 * Le temps pendant lequel un nouvel écran d'attente reprend l'attente qui
 * vient de finir, au lieu d'en commencer une autre.
 *
 * Le relais entre le chargement de la route et celui de la page se fait dans
 * le même rendu ; la marge couvre un aller-retour qui tomberait entre les
 * deux, sans aller jusqu'à confondre deux attentes qu'on a vues séparées.
 */
export const RELAIS_MS = 400;

/**
 * Le voile qui ferme une attente : il couvre l'écran depuis la gauche, tient
 * le temps que l'écran change dessous, et repart par la droite. Moins d'une
 * seconde en tout — c'est ce qu'on s'accordait pour que la fin soit propre.
 */
export const VOILE_DE_SORTIE = { couvreMs: 360, tientMs: 140, decouvreMs: 460 } as const;

/** Un écran d'attente qui arrive reprend-il l'attente en cours ? */
export function reprendLAttente({
  montes,
  finPrecedenteMs,
  maintenantMs,
}: {
  /** Combien d'écrans d'attente sont encore à l'écran. */
  montes: number;
  /** Quand le dernier a été retiré, ou null s'il n'y en a jamais eu. */
  finPrecedenteMs: number | null;
  maintenantMs: number;
}): boolean {
  if (montes > 0) return true;
  return finPrecedenteMs !== null && maintenantMs - finPrecedenteMs <= RELAIS_MS;
}

/**
 * Comment finit une attente qui a duré `dureeMs` : sous le voile si elle
 * s'est vue, d'une coupe sinon — lui ajouter un voile d'une seconde ferait
 * attendre pour rien. Sans mouvement, toujours d'une coupe.
 */
export function finDeLAttente(dureeMs: number, mouvementReduit: boolean): "voile" | "coupe" {
  return !mouvementReduit && dureeMs >= APPARITION_MS ? "voile" : "coupe";
}
