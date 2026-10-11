/**
 * Les lettres des propositions, chacune sa couleur — A bleu, B or, C violet,
 * D orange —, comme dans la maquette de la trappe (octobre 2026).
 *
 * Elles suivent l'ordre où l'écran MONTRE les propositions, et non celui de
 * la base : la lettre est un repère pour l'œil, d'un écran à l'autre de la
 * même personne — la question puis sa trappe —, pas un identifiant. Deux
 * écrans de la même partie peuvent donc appeler « A » deux propositions
 * différentes ; rien ne s'échange par la lettre.
 */
export const LETTRES_DES_PROPOSITIONS: readonly { lettre: string; teinte: string }[] = [
  { lettre: "A", teinte: "#6d8bff" },
  { lettre: "B", teinte: "#ffc63d" },
  { lettre: "C", teinte: "#a46bff" },
  { lettre: "D", teinte: "#ff9a3d" },
  { lettre: "E", teinte: "#2ee6c8" },
  { lettre: "F", teinte: "#ff5fa8" },
];
