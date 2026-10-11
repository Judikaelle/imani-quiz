/**
 * La pile des stickers détachés, dans la barre du haut : où chacun s'y tient.
 *
 * Voir components/stickers/planche.tsx. Le calcul est à part pour se
 * vérifier sans navigateur : c'est lui qui promet que la pile tient dans la
 * bande que la barre laisse libre, et ne déborde pas sur l'écran.
 */

/** Combien de stickers la pile montre : les plus récents. Les autres attendent dessous. */
export const VISIBLES_DANS_LA_PILE = 4;

/**
 * La hauteur d'un sticker dans la pile, en pixels. La bande en mesure 40,
 * comme les boutons de la barre ; un sticker est penché, et sa boîte
 * penchée dépasse sa hauteur droite : 34 laisse la place de l'inclinaison.
 */
export const HAUTEUR_DANS_LA_PILE_PX = 34;

/** En deçà, la bande est trop étroite pour qu'on la mesure : on s'en tient à elle. */
const LARGEUR_MIN_PX = 48;

/** Le jeu de cartes : les précédents dépassent de part et d'autre du dessus. */
const DECALAGES = [0, -10, 10, -18];
const ROTATIONS = [0, -5, 5, -8];

export interface PlaceDansLaPile {
  /** L'échelle du sticker, à partir de sa taille de mise en page. */
  echelle: number;
  /** Son décalage horizontal depuis le centre de la pile, en pixels. */
  decalage: number;
  /** Son inclinaison en plus de la sienne, en degrés. */
  rotation: number;
}

/**
 * La place d'un sticker dans la pile : `profondeur` 0 pour celui du dessus.
 * `largeurDeLaPile` est la bande libre de la barre, 0 tant qu'elle n'est pas
 * mesurée.
 */
export function placeDansLaPile(
  sticker: { largeur: number; hauteur: number },
  profondeur: number,
  largeurDeLaPile: number,
): PlaceDansLaPile {
  const k = Math.min(Math.max(0, profondeur), DECALAGES.length - 1);
  const parLaHauteur = HAUTEUR_DANS_LA_PILE_PX / Math.max(1, sticker.hauteur);
  const place = largeurDeLaPile > 0 ? Math.max(LARGEUR_MIN_PX, largeurDeLaPile) - 2 * Math.abs(DECALAGES[k]) : Infinity;
  const parLaLargeur = place / Math.max(1, sticker.largeur);
  return { echelle: Math.min(1, parLaHauteur, parLaLargeur), decalage: DECALAGES[k], rotation: ROTATIONS[k] };
}
