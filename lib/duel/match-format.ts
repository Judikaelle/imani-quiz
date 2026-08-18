// Pure constants, deliberately with no import of lib/db or lib/duel/match.ts:
// this file is imported from client components (the Playoff creation form,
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

export function playoffLabel(maxRounds: number): string {
  return `Playoff BO${maxRounds}`;
}
