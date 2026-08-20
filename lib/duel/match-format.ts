// Pure constants, deliberately with no import of lib/db or lib/duel/match.ts:
// this file is imported from client components (the Playoffs creation form,
// the match tracker header), and anything that pulls in the DB layer breaks
// the client bundle — same reason duel-play.tsx duplicates `shuffle` rather
// than importing it from lib/quiz/queries.ts.

/** Odd only — an even round count could end in a tie with no way to decide it. */
export const MATCH_ROUND_COUNTS = [3, 5, 7, 9, 11, 13, 15, 17, 19, 21];

export const MATCH_ROUND_QUESTION_COUNTS = [3, 5, 7, 10, 15, 20];

/** First to this many round wins takes the match — the rest never gets played. */
export function roundsToWin(maxRounds: number): number {
  return Math.ceil((maxRounds + 1) / 2);
}

/**
 * Comment les thèmes des manches sont décidés à la création.
 *
 * Dans les trois cas le thème reste caché jusqu'au début de sa manche (voir
 * scoreMatchRounds) : même celui qui les a choisis ne les annonce pas à
 * l'adversaire à l'avance.
 */
export const MATCH_THEME_MODES = ["random-per-round", "random-single", "manual"] as const;
export type MatchThemeMode = (typeof MATCH_THEME_MODES)[number];

export const MATCH_THEME_MODE_LABELS: Record<MatchThemeMode, string> = {
  "random-per-round": "Aléatoire par manche",
  "random-single": "Un seul thème, aléatoire",
  manual: "Je choisis",
};

/** Valeur d'une manche laissée au hasard en mode manuel — jamais un slug réel, qui ne contient pas de « ? ». */
export const RANDOM_THEME = "?random";

export function playoffLabel(maxRounds: number): string {
  return `Playoffs BO${maxRounds}`;
}
