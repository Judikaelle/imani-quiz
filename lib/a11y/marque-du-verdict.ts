/**
 * La marque d'un verdict, à côté de sa couleur.
 *
 * Le vert « juste » (`--candy-win`) et le rouge « raté » (`--candy-lose`) se
 * rapprochent beaucoup en deutéranopie : un écart de 13,7 (ΔE, simulation de
 * Machado) contre 121 en vision normale, et deux clartés voisines. Plutôt que
 * de toucher aux couleurs du jeu, chaque aplat qui dit juste ou raté porte
 * aussi sa forme, comme le faisait déjà le projecteur du Multijoueur. Relevé
 * par l'audit d'accessibilité du 20 novembre 2026.
 *
 * La marque se pose en `aria-hidden` : le lecteur d'écran a déjà le verdict
 * en mots, et l'entendre dire « coche » devant chaque proposition n'apprend
 * rien de plus.
 */
export const marqueDuVerdict = (correct: boolean): "✓" | "✗" => (correct ? "✓" : "✗");
