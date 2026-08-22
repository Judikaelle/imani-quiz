/**
 * Ce que Tricky Quiz possède : les trois tables du jeu.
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
export { duelAnswer, duelMatch, duelSession } from "./schema";
