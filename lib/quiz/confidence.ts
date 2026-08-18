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
  { value: "high", emoji: "😎", label: "Sûr de moi" },
  { value: "certain", emoji: "🎯", label: "Les yeux fermés" },
];

export const CONFIDENCE_BY_VALUE = Object.fromEntries(CONFIDENCE_OPTIONS.map((o) => [o.value, o])) as Record<
  Confidence,
  (typeof CONFIDENCE_OPTIONS)[number]
>;

export const CONFIDENCE_LABEL = Object.fromEntries(
  CONFIDENCE_OPTIONS.map((o) => [o.value, `${o.emoji} ${o.label}`]),
) as Record<Confidence, string>;

/** Rank on the scale, 0 (lowest) to 4 — for anything that needs to compare two claims. */
export const CONFIDENCE_RANK = Object.fromEntries(CONFIDENCE_OPTIONS.map((o, i) => [o.value, i])) as Record<
  Confidence,
  number
>;

/**
 * What claiming a level is worth on a correct answer, as a multiplier.
 *
 * Backing yourself has to pay, or the claim costs nothing and everyone
 * shrugs. Wrong answers stay at zero whatever was claimed: this rewards
 * committing, it doesn't punish admitting you don't know.
 */
export const CONFIDENCE_MULTIPLIER: Record<Confidence, number> = {
  low: 0.7,
  unsure: 0.85,
  medium: 1,
  high: 1.2,
  certain: 1.45,
};
