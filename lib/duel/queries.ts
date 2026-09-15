/**
 * Le duel, en un seul endroit — pour les appelants.
 *
 * Ce fichier portait mille lignes et trente exports : la création, le salon,
 * les réponses, le projecteur, l'arbitre et la lecture de l'état. Six métiers
 * dans un fichier qu'on ouvrait pour en changer un.
 *
 * Il est découpé par métier, et reste ici comme façade : ce que les appelants
 * importaient de `@/lib/duel/queries` s'y importe toujours. Un module qui ne
 * fait que réexporter n'apprend rien à personne — mais il évite de toucher
 * quarante lignes d'import pour un rangement, et de mêler deux changements
 * dans la même livraison.
 *
 * Pour travailler, viser le métier :
 *
 * - [`chrono`](./chrono.ts) — les durées, l'arrondi des départs, le temps
 *   annoncé par le navigateur et borné par le serveur ;
 * - [`creation`](./creation.ts) — le tirage, le code, les parties fabriquées ;
 * - [`salle`](./salle.ts) — entrer, choisir sa figure, se déclarer prêt, partir ;
 * - [`reponses`](./reponses.ts) — la proposition, puis la certitude qui engage ;
 * - [`projecteur`](./projecteur.ts) — lancer, avancer, couper court ;
 * - [`arbitre`](./arbitre.ts) — la seule fonction qui fait avancer un duel ;
 * - [`etat`](./etat.ts) — ce que la salle lit, et rien de plus.
 */
export { DUEL_COUNTDOWN_SECONDS, DUEL_STAKE_GRACE_SECONDS, DUEL_TIMER_SECONDS, tempsRetenu } from "@/lib/duel/chrono";
export {
  type CreateDuelOptions,
  type DebugReponse,
  createDuel,
  createDuelSurQuestions,
  creerDuelTermine,
  uniqueCode,
} from "@/lib/duel/creation";
export {
  type JoinDuelResult,
  abandonDuel,
  joinDuel,
  joinLatestDuel,
  setDuelAvatar,
  setDuelReady,
} from "@/lib/duel/salle";
export { setDuelConfidence, submitDuelAnswer } from "@/lib/duel/reponses";
export {
  type RevealVote,
  SAUT_REVEAL_MAX_MS,
  skipDuelRevealBeats,
  startDuelReveal,
  voteDuelReveal,
} from "@/lib/duel/projecteur";
export { doitArbitrer, refereeDuel } from "@/lib/duel/arbitre";
export {
  type DuelResultRow,
  type DuelState,
  type PlayableQuestion,
  etatPourLecteur,
  getDuelState,
  readDuelState,
  withoutSolution,
} from "@/lib/duel/etat";
