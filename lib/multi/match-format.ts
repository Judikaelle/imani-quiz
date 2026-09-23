// Pure constants, deliberately with no import of lib/db or lib/multi/match.ts
// — même raison que lib/duel/match-format.ts, qu'on réutilise ici tel quel :
// ce fichier est importé depuis le formulaire de création des Playoffs, un
// composant client.
export {
  ALL_THEMES,
  MATCH_ROUND_COUNTS,
  MATCH_ROUND_QUESTION_COUNTS,
  MATCH_THEME_MODE_LABELS,
  MATCH_THEME_MODES,
  type MatchThemeMode,
  playoffLabel,
  RANDOM_THEME,
  roundsToWin,
} from "@/lib/duel/match-format";

import { roundsToWin } from "@/lib/duel/match-format";

/**
 * Ce qui change avec N joueurs : la notion même de « gagnant » d'une manche.
 *
 * Le duel note chaque manche host/guest, deux positions fixes pour toute la
 * partie. Une manche à plusieurs n'a pas de position fixe — juste un rang 1,
 * tenu par qui que ce soit du roster, et parfois par personne (rang 1
 * partagé : voir mouvementsDe dans lib/multi/reveal.ts, qui applique déjà la
 * même idée à une seule question).
 */
export interface RoundOutcomeMulti {
  round: number;
  /** null : manche pas encore jouée, ou premier rang partagé — personne ne l'emporte. */
  winner: string | null;
}

/** Manches gagnées par ce joueur, parmi celles qu'on lui montre. */
export function winsOf(rounds: RoundOutcomeMulti[], username: string): number {
  return rounds.filter((r) => r.winner === username).length;
}

/**
 * Qui remporte le match, d'après les manches gagnées par chacun.
 *
 * Généralise deciderIssueDuMatch (lib/duel/match-format.ts) à un roster
 * quelconque : le seuil de majorité (roundsToWin) ne dépend que du format,
 * pas du nombre de joueurs — réutilisé tel quel. Ce qui change, c'est qu'un
 * gagnant est un nom parmi le roster plutôt qu'un « host »/« guest » fixe,
 * et qu'à l'épuisement des manches plusieurs joueurs peuvent partager le
 * plus haut total — le match est alors nul entre eux.
 *
 * @returns null tant que le match peut continuer ; sinon les vainqueurs — un
 * seul en temps normal, plusieurs seulement si les manches s'épuisent sur
 * une égalité.
 */
export function deciderIssueDuMatchMulti(
  wins: Map<string, number>,
  joueurs: string[],
  manchesJouees: number,
  maxRounds: number,
): string[] | null {
  const seuil = roundsToWin(maxRounds);
  const compte = (u: string) => wins.get(u) ?? 0;

  const clinche = joueurs.filter((u) => compte(u) >= seuil);
  if (clinche.length > 0) return clinche;

  if (manchesJouees >= maxRounds) {
    const meilleur = Math.max(0, ...joueurs.map(compte));
    return joueurs.filter((u) => compte(u) === meilleur);
  }
  return null;
}
