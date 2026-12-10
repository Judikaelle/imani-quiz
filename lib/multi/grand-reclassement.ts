/**
 * LE GRAND RECLASSEMENT (Tony, 2 décembre 2026 : « fais l'animation du
 * changement de classement à la toute fin, quand le calcul de tous les points
 * sera fini — seulement à la fin, une animation chouette, avec des effets »).
 *
 * Dans l'Arène, le classement garde l'ordre d'avant la question pendant que
 * les points arrivent : les scores montent, personne ne bouge. Puis, la course
 * finie, tout se reclasse d'un coup : les lignes se soulèvent, celles qui
 * montent filent vers le haut en dépassant un peu leur place, celles qui
 * descendent plongent, les rangs basculent, et la couronne change de tête.
 *
 * Ici, seulement les temps : quand chaque ligne part, combien de temps elle
 * voyage, et comment. Les effets sont en CSS (`.reclasse-*`, app/globals.css),
 * réglés sur ces temps : une animation CSS reste fluide quand l'horloge
 * partagée ne bat que toutes les 60 ms.
 */

/** Toutes les lignes se soulèvent d'abord, ensemble. */
export const LEVEE_MS = 320;
/** Un voyage d'une place, puis un peu plus par place de plus. */
const TRAJET_MS = 620;
const PAR_PLACE_MS = 90;
/** Les lignes partent l'une après l'autre, de celle qui finit en haut à celle qui finit en bas. */
const ECART_DES_DEPARTS_MS = 70;
/** Après la dernière arrivée : les rangs basculent, la couronne tombe, les lueurs s'éteignent. */
export const APRES_LES_ARRIVEES_MS = 1_100;
/** Le temps que la frise garde au grand reclassement, à huit comme à deux. */
export const GRAND_RECLASSEMENT_MS = 3_200;

export interface MouvementDeLigne {
  username: string;
  /** Sa place avant, et après (0 pour la première ligne). */
  de: number;
  vers: number;
  /** Quand elle part, depuis le début du grand reclassement, et combien de temps elle voyage. */
  depart: number;
  duree: number;
  /** Comment elle voyage : qui monte dépasse un peu sa place et y revient ; qui descend plonge sans rebond. */
  courbe: "monte" | "descend" | "reste";
}

/** Le ressort de qui monte : il dépasse sa place d'un peu, puis s'y pose. */
export const COURBE_QUI_MONTE = "cubic-bezier(0.34, 1.45, 0.5, 1)";
/** La plongée de qui descend : elle accélère, puis se freine sans rebond. */
export const COURBE_QUI_DESCEND = "cubic-bezier(0.55, 0, 0.25, 1)";

/**
 * Le voyage de chaque ligne, de l'ordre d'avant à celui d'après. Une ligne qui
 * ne change pas de place ne voyage pas (`duree` 0), mais se soulève avec les
 * autres.
 */
export function mouvementsDuReclassement(avant: string[], apres: string[]): MouvementDeLigne[] {
  return apres.map((username, vers) => {
    const de = Math.max(0, avant.indexOf(username));
    const ecart = Math.abs(vers - de);
    return {
      username,
      de,
      vers,
      depart: LEVEE_MS + vers * ECART_DES_DEPARTS_MS,
      duree: ecart === 0 ? 0 : TRAJET_MS + (ecart - 1) * PAR_PLACE_MS,
      courbe: vers < de ? "monte" : vers > de ? "descend" : "reste",
    };
  });
}

/** Quand tout est posé — la dernière ligne arrivée —, depuis le début du grand reclassement. */
export function finDesArrivees(mouvements: MouvementDeLigne[]): number {
  return Math.max(LEVEE_MS, ...mouvements.map((m) => m.depart + m.duree));
}

/** Le nouveau meneur, s'il y en a un : la tête a changé. Null sinon (ou à égalité de rangs, la même tête). */
export function nouveauMeneur(avant: string[], apres: string[]): string | null {
  return apres[0] !== undefined && apres[0] !== avant[0] ? apres[0] : null;
}
