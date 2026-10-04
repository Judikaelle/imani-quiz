// Pure constants, deliberately with no import of lib/db or lib/duel/match.ts:
// this file is imported from client components (the Playoffs creation form,
// the match tracker header), and anything that pulls in the DB layer ships
// drizzle-orm and the whole schema to the browser — same reason `melange`
// lives in lib/quiz/melange.ts. lib/depot/garde-client.test.ts keeps it so.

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
/**
 * Deux façons de fixer les thèmes, et non trois.
 *
 * « Un seul thème, aléatoire » a été retiré : il tirait un thème imposé pour
 * tout le match, ce que personne ne choisissait — qui veut un thème unique le
 * choisit, et qui accepte le hasard le préfère renouvelé à chaque manche.
 */
export const MATCH_THEME_MODES = ["random-per-round", "manual"] as const;
export type MatchThemeMode = (typeof MATCH_THEME_MODES)[number];

export const MATCH_THEME_MODE_LABELS: Record<MatchThemeMode, string> = {
  "random-per-round": "Aléatoire par manche",
  manual: "Je choisis",
};

/** Valeur d'une manche laissée au hasard en mode manuel — jamais un slug réel, qui ne contient pas de « ? ». */
export const RANDOM_THEME = "?random";

/** Une manche ouverte à tout le corpus — même valeur sentinelle, même raison : un slug ne contient pas de « ? ». */
export const ALL_THEMES = "?toutes";

export function playoffLabel(maxRounds: number): string {
  return `Playoffs BO${maxRounds}`;
}

export type IssueDuMatch = "host" | "guest" | "draw" | null;

/**
 * Qui remporte le match, d'après les manches gagnées.
 *
 * Extrait de la lecture d'état, où il était enfoui : c'est le calcul qui avait
 * déclaré « Match nul » un BO3 gagné une manche à zéro. Le cas se produit dès
 * qu'une manche finit à égalité de points — les manches s'épuisent alors sans
 * que personne n'atteigne le seuil, et l'issue revient à qui en a gagné le
 * plus. Un « nul » inconditionnel passait inaperçu tant qu'aucune manche
 * n'était nulle, un format impair désignant sinon toujours un vainqueur.
 *
 * @returns null tant que le match peut continuer.
 */
export function deciderIssueDuMatch(
  hostWins: number,
  guestWins: number,
  manchesJouees: number,
  maxRounds: number,
): IssueDuMatch {
  const seuil = roundsToWin(maxRounds);
  if (hostWins >= seuil) return "host";
  if (guestWins >= seuil) return "guest";
  if (manchesJouees >= maxRounds) {
    return hostWins > guestWins ? "host" : hostWins < guestWins ? "guest" : "draw";
  }
  return null;
}
