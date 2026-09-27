import { MATCH_ROUND_COUNTS } from "@/lib/duel/match-format";
import { DUEL_TIMER_SECONDS } from "@/lib/duel/chrono";

/**
 * Ce qu'une création de partie accepte, quoi qu'on lui envoie.
 *
 * Les écrans ne proposent que des crans raisonnables, mais la création est
 * une action serveur : une adresse qu'on peut appeler avec n'importe quelles
 * valeurs, et le mot de passe de démonstration circule chez les testeurs. Un
 * chrono à zéro fermait chaque question à l'instant où elle s'ouvrait ; un
 * Playoffs en mille manches faisait tirer mille thèmes.
 *
 * Des bornes plutôt que les crans exacts : les tests, le mode debug et les
 * parcours créent des parties de trois questions ou de trente secondes, qui
 * n'ont rien d'anormal. Ce qu'on écarte, c'est ce qui n'est plus une partie.
 *
 * Pur, sans base : importable d'un test comme d'une action.
 */
export const BORNES = {
  questions: { min: 1, max: 30, defaut: 10 },
  chrono: { min: 5, max: 60, defaut: DUEL_TIMER_SECONDS },
  questionsParManche: { min: 1, max: 20, defaut: 5 },
  // La borne du mode CLASSIQUE : sa table pleine moins l'hôte. Un Battle
  // Royale en accepte quarante-neuf, et c'est `bornesDesBots` (lib/multi/
  // regles.ts) qui élargit celle-ci par mode — là-bas plutôt qu'ici, où il
  // faudrait importer le plafond des modes dans un module du duel.
  bots: { min: 0, max: 7, defaut: 0 },
  // Les vies distribuées au départ d'une royale — trois, comme annoncé aux
  // joueurs. Sans plafond, `viesInitiales: 9999` s'écrivait telle quelle en
  // base (voir lib/multi/salle.ts) : une royale à 9 999 vies n'en est plus
  // une, elle ne se termine jamais. Neuf en haut : de quoi encaisser quelques
  // faux pas sans étirer la partie au point qu'elle ressemble au classique.
  vies: { min: 1, max: 9, defaut: 3 },
} as const;

/** Un entier dans [min, max] ; ce qui n'est pas un nombre fini prend la valeur par défaut. */
export function borner(valeur: unknown, { min, max, defaut }: { min: number; max: number; defaut: number }): number {
  if (typeof valeur !== "number" || !Number.isFinite(valeur)) return defaut;
  return Math.min(max, Math.max(min, Math.round(valeur)));
}

/** Le format d'un Playoffs : l'un de ceux que le jeu sait jouer, sinon le plus court. */
export function formatDeMatch(maxRounds: unknown): number {
  return MATCH_ROUND_COUNTS.includes(maxRounds as number) ? (maxRounds as number) : MATCH_ROUND_COUNTS[0];
}
