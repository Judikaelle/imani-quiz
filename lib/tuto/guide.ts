/**
 * Le guide des explications : une seule figure, la même pour tout le monde.
 *
 * Jusqu'au 14 décembre 2026, c'était TA figure qui proposait le tuto au salon
 * puis te l'expliquait. Tony l'a voulue unique : un personnage qu'on
 * reconnaît d'une partie à l'autre, et qui ne se confond pas avec toi ni avec
 * les autres joueurs de la table.
 *
 * Sans import de lib/db : le salon comme la fenêtre du tuto la lisent.
 */

import type { Figure } from "@/lib/figure/figure";

// Une goutte dorée en haut-de-forme : l’or du bouton « Découvrir le jeu »,
// et une coiffe qui en fait un personnage plutôt qu’un joueur de plus.
export const GUIDE_DU_TUTO: Figure = {
  couleur: "ffc63d",
  forme: "goutte",
  yeux: "etoiles",
  bouche: "rire",
  coiffe: "haut",
  accessoire: "monocle",
  badge: "aucun",
};

/**
 * Son nom pour le moteur : il ne s'affiche pas, il décale seulement le rythme
 * de sa figure vivante (`decalageDeVie`) — toujours le même, donc.
 */
export const NOM_DU_GUIDE = "guide-du-tuto";
