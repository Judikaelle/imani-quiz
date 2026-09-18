/**
 * L'échelle verticale d'un graphe de scores : jusqu'où monte l'axe, et de
 * quel pas.
 *
 * Trois paliers fixes — 20, 50, 100 — donnaient une échelle qui dépassait
 * largement le score : cent six points montaient à cent cinquante, et les
 * deux courbes se tassaient dans le tiers bas du cadre. On lisait alors du
 * vide plutôt qu'un écart.
 *
 * Le pas se choisit donc pour tenir en quatre à six lignes au-dessus du
 * score réel, dans une suite qui tombe juste à la lecture : 5, 10, 20, 25,
 * 50, 100, 200, 250… — jamais 30 ni 40, qu'on ne compte pas de tête.
 */
const PAS = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

/** Combien de lignes on vise au-dessus de zéro : assez pour situer, pas assez pour encombrer. */
const LIGNES_VISEES = 5;

export function echelleDuGraphe(sommet: number): { maxY: number; pas: number } {
  const utile = Math.max(1, sommet);
  const pas = PAS.find((p) => utile / p <= LIGNES_VISEES) ?? PAS[PAS.length - 1];
  return { maxY: Math.max(pas, Math.ceil(utile / pas) * pas), pas };
}
