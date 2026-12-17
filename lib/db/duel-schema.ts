/**
 * Ce que Tricky Quiz possède : les tables du jeu — duels, entraînement —, son
 * journal d'erreurs, les questions signalées par les joueurs, le journal des
 * retouches que l'équipe fait aux questions depuis le Debug, la figure de
 * chaque compte, l'album de chacun, et le sort des lots d'astuces relus.
 *
 * Séparé de schema.ts, qui décrit la base de questions — à Hyphe jusqu'au
 * 23 novembre 2026, à Tricky Quiz depuis, migrée par drizzle.contenu.config.ts.
 * C'est ce fichier — et lui seul — que drizzle-kit lit pour produire les
 * migrations de la base de jeu : chaque base a sa table de suivi.
 *
 * Les définitions restent dans schema.ts pour l'instant : les déplacer
 * demanderait de dupliquer les types partagés, et la frontière qui compte est
 * celle du droit d'écriture, pas celle du fichier.
 */
export {
  albumPartie,
  astuceDeLot,
  etapeDArrivee,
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
  retourJoueur,
  questionSignalement,
  soloAnswer,
  soloSession,
  statsEnvoyees,
  tentative,
} from "./schema";
