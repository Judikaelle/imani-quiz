// Pure constants, deliberately with no import of lib/db or lib/duel/match.ts:
// this file is imported from client components (the Best of X creation form,
// the match tracker header), and anything that pulls in the DB layer breaks
// the client bundle — same reason duel-play.tsx duplicates `shuffle` rather
// than importing it from lib/quiz/queries.ts.

export type DuelMatchFormat = "bo3" | "bo5" | "bo7";

export const MATCH_FORMATS: DuelMatchFormat[] = ["bo3", "bo5", "bo7"];

export const MATCH_MAX_ROUNDS: Record<DuelMatchFormat, number> = { bo3: 3, bo5: 5, bo7: 7 };

/** First to this many round wins takes the match — the rest never gets played. */
export const MATCH_ROUNDS_TO_WIN: Record<DuelMatchFormat, number> = { bo3: 2, bo5: 3, bo7: 4 };

export const MATCH_FORMAT_LABEL: Record<DuelMatchFormat, string> = {
  bo3: "Best of 3",
  bo5: "Best of 5",
  bo7: "Best of 7",
};
