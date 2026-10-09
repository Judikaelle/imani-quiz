/**
 * Le salut des survivantes, la scène de la grille entre deux questions, hors
 * React. La bonne réponse se dit par la trappe (lib/multi/trappe.ts), qui a
 * remplacé en octobre 2026 la roulette et la poursuite du balayage : le gradin
 * s'ouvre résolu, et ne fait plus que saluer celles qui restent.
 *
 * Joué sur l'horloge de la grille servie par le serveur, jamais sur un
 * compteur d'intervalles : un onglet qui revient d'un gel claque sur la bonne
 * image au lieu de tout rejouer en accéléré. Ce qui décide vit ici et se
 * teste ; les composants ne font que peindre.
 *
 * Les durées viennent des maquettes du 29 septembre 2026.
 */

/* ---------------------------------------------------------------------------
   LE SALUT
   --------------------------------------------------------------------------- */

/** Le premier saut, compté depuis l'ouverture de la grille. */
export const SAUT_DEPART_MS = 150;
/** Ce que dure un saut. */
export const SAUT_MS = 620;
/** « N en lice » s'affiche au centre. */
export const ANNONCE_MS = 700;
/** …puis file se ranger dans l'en-tête. */
export const ANNONCE_DEPART_MS = 2_000;
/** Les figures grandissent en prenant la place laissée vide. */
export const PROMOTION_MS = 2_250;
/** Le salut entier : la promotion finie. */
export const SALUT_MS = 3_000;

/**
 * L'écart entre deux sauts : 60 ms, et moins quand elles sont nombreuses —
 * la cascade ne dépasse jamais six cents millisecondes, sans quoi la
 * cinquantième sauterait après que l'annonce a commencé.
 */
export function ecartDuSaut(survivantes: number): number {
  return Math.min(60, Math.floor(600 / Math.max(1, survivantes)));
}

export interface EtatDuSalut {
  /** Les survivantes sautent-elles encore ? */
  cascade: boolean;
  /** L'annonce « N en lice » est-elle à l'écran ? */
  annonce: "absente" | "au-centre" | "au-rangement";
  /** Les figures ont-elles pris leur nouvelle taille ? */
  promue: boolean;
}

/**
 * Où en est le salut, `depuisFinMs` après l'ouverture de la grille.
 *
 * Négatif : la grille n'est pas encore ouverte, rien du salut n'a commencé.
 */
export function salut(depuisFinMs: number, survivantes: number): EtatDuSalut {
  if (depuisFinMs < 0) return { cascade: false, annonce: "absente", promue: false };
  const finCascade = SAUT_DEPART_MS + Math.max(0, survivantes - 1) * ecartDuSaut(survivantes) + SAUT_MS;
  const annonce =
    depuisFinMs < ANNONCE_MS
      ? "absente"
      : depuisFinMs < ANNONCE_DEPART_MS
        ? "au-centre"
        : depuisFinMs < ANNONCE_DEPART_MS + 480
          ? "au-rangement"
          : "absente";
  return { cascade: depuisFinMs < finCascade, annonce, promue: depuisFinMs >= PROMOTION_MS };
}
