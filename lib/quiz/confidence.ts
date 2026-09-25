/**
 * Certainty-Based Marking levels, shared by the solo quiz, the duel and the
 * calibration panel.
 *
 * Five steps rather than three: with only "au hasard / pas sûr / sûr de moi"
 * the middle option absorbs everything one isn't willing to claim outright,
 * and the scale stops telling you much. The three original slugs are kept
 * exactly as they were — answers recorded before this still resolve — and the
 * two new ones slot in around them.
 */
export type Confidence = "low" | "unsure" | "medium" | "high" | "certain";

export const CONFIDENCE_OPTIONS: { value: Confidence; emoji: string; label: string }[] = [
  { value: "low", emoji: "🎲", label: "Au hasard" },
  { value: "unsure", emoji: "🤷", label: "Pas trop" },
  { value: "medium", emoji: "🤔", label: "Moyen" },
  { value: "high", emoji: "😎", label: "J'y crois" },
  { value: "certain", emoji: "🎯", label: "Les yeux fermés" },
];

export const CONFIDENCE_BY_VALUE = Object.fromEntries(CONFIDENCE_OPTIONS.map((o) => [o.value, o])) as Record<
  Confidence,
  (typeof CONFIDENCE_OPTIONS)[number]
>;

export const CONFIDENCE_LABEL = Object.fromEntries(
  CONFIDENCE_OPTIONS.map((o) => [o.value, `${o.emoji} ${o.label}`]),
) as Record<Confidence, string>;

/**
 * Vrai si la valeur est l'un des cinq niveaux.
 *
 * Une certitude arrive par une action serveur, donc d'une requête que
 * n'importe qui peut fabriquer — le type `Confidence` ne dit rien de ce qui
 * transite réellement. Une valeur inconnue passait jusqu'au barème, où
 * `bareme[confidence]` rendait `undefined` : le total de la partie devenait
 * NaN, pour les deux joueurs.
 */
export function estConfiance(valeur: unknown): valeur is Confidence {
  return typeof valeur === "string" && CONFIDENCE_OPTIONS.some((o) => o.value === valeur);
}

/** Rank on the scale, 0 (lowest) to 4 — for anything that needs to compare two claims. */
export const CONFIDENCE_RANK = Object.fromEntries(CONFIDENCE_OPTIONS.map((o, i) => [o.value, i])) as Record<
  Confidence,
  number
>;
