/**
 * La taille du « Le savais-tu ? » dans la bulle de la trappe.
 *
 * Pur, sans écran : la mesure est passée en argument (`lignesA`), pour qu'un
 * test la simule. L'écran mesure en vrai, dans trappe-de-royale.tsx.
 *
 * `lignesA(taille)` dit sur combien de lignes le texte tombe à cette taille
 * en pixels, ou à sa taille d'origine quand `taille` est null.
 */
export interface TailleDeLInfo {
  /** La taille à poser en pixels, ou null pour garder celle de la feuille. */
  taille: number | null;
  /** Faux : même ainsi, le texte ne tient pas — la bulle se tait. */
  tient: boolean;
}

/** Ce qu'on vise : la bulle de la maquette (Pierre, 27 octobre 2026). */
const LIGNES_VISEES = 2;
/**
 * Ce qu'on accepte plutôt que de se taire. Il se taisait au-delà de deux, et
 * à 200 % de zoom c'était presque toujours : l'information disparaissait pour
 * qui en avait le plus besoin (audit d'accessibilité du 20 novembre 2026).
 */
const LIGNES_ADMISES = 4;

/**
 * Deux lignes si possible, en se resserrant d'un demi-pixel à la fois jusqu'à
 * 0,85 rem ; sinon trois ou quatre, à la taille d'origine — un texte plus long
 * se lit mieux qu'un texte plus petit ; au-delà, la bulle se tait.
 */
export function tailleDeLInfo(lignesA: (taille: number | null) => number, base: number, rem: number): TailleDeLInfo {
  const dOrigine = lignesA(null);
  if (dOrigine <= LIGNES_VISEES) return { taille: null, tient: true };
  for (let taille = base - 0.5; taille >= 0.85 * rem; taille -= 0.5) {
    if (lignesA(taille) <= LIGNES_VISEES) return { taille, tient: true };
  }
  return { taille: null, tient: dOrigine <= LIGNES_ADMISES };
}
