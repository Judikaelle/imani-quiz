// Pure constants, deliberately with no import of lib/db or lib/duel/match.ts:
// this file is imported from client components (the Playoffs creation form,
// the match tracker header), and anything that pulls in the DB layer breaks
// the client bundle — same reason duel-play.tsx duplicates `shuffle` rather
// than importing it from lib/quiz/queries.ts.

/** Odd only — an even round count could end in a tie with no way to decide it. */
/**
 * Trois formats, et pas dix.
 *
 * Les formats longs promettaient ce que le corpus ne peut pas tenir : un BO21
 * de 20 questions en demande 420, quand un thème en compte une centaine. On
 * revoyait donc les mêmes questions dans le même match. Trois manches, cinq ou
 * sept — de quoi jouer une soirée sans épuiser un thème.
 */
export const MATCH_ROUND_COUNTS = [3, 5, 7];

export const MATCH_ROUND_QUESTION_COUNTS = [3, 5, 7, 10, 15, 20];

/**
 * Les manches dont un joueur peut légitimement connaître l'issue : celles
 * qu'il a dépassées, plus celle qu'il regarde une fois son reveal joué.
 *
 * hostWins/guestWins, côté serveur, comptent toute manche terminée à
 * l'instant où elle est scorée — ce qui va plus vite que le reveal censé
 * l'annoncer. Tout affichage de score passe donc par ici, faute de quoi deux
 * compteurs à l'écran finissent par raconter deux histoires différentes.
 *
 * Le type vient de lib/duel/match.ts, en import de type seulement : il
 * s'efface à la compilation et n'entraîne pas la couche base dans le bundle
 * client (voir l'entête de ce fichier).
 */
export function knownRounds<T extends RoundOutcome>(rounds: T[], viewing: number, revealed: Set<number>): T[] {
  return rounds.filter((r) => r.winner !== null && (r.round < viewing || revealed.has(r.round)));
}

export function scoreOf(rounds: RoundOutcome[], me: "host" | "guest"): { mine: number; theirs: number } {
  return {
    mine: rounds.filter((r) => r.winner === me).length,
    theirs: rounds.filter((r) => r.winner !== "draw" && r.winner !== me).length,
  };
}

/** Ce que knownRounds/scoreOf ont besoin de savoir d'une manche — DuelMatchRoundInfo en est un sur-ensemble. */
export interface RoundOutcome {
  round: number;
  winner: "host" | "guest" | "draw" | null;
}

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
