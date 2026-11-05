/**
 * Ce que Tricky Quiz possède : les tables du jeu — duels, entraînement —, son
 * journal d'erreurs, les questions signalées par les joueurs, le journal des
 * retouches que l'équipe fait aux questions depuis le Debug, la figure de
 * chaque compte, et l'album de chacun.
 *
 * Séparé de schema.ts, qui décrit le contenu appartenant à Hyphe. C'est ce
 * fichier — et lui seul — que drizzle-kit lit pour produire les migrations de
 * la base de duel : Tricky Quiz ne migre plus la base de contenu, et les deux
 * dépôts ne se marchent donc plus sur la table de suivi.
 *
 * Les définitions restent dans schema.ts pour l'instant : les déplacer
 * demanderait de dupliquer les types partagés, et la frontière qui compte est
 * celle du droit d'écriture, pas celle du fichier.
 */
export {
  albumPartie,
  appError,
  autocollantGagne,
  duelAnswer,
  duelMatch,
  duelSession,
  figureJoueur,
  partie,
  partieJoueur,
  partieMatch,
  partieMatchJoueur,
  partieReponse,
  questionRetouche,
  questionSignalement,
  soloAnswer,
  soloSession,
  statsEnvoyees,
  tentative,
} from "./schema";
