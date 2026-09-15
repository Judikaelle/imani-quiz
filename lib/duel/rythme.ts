import { estTempo, type Tempo } from "@/lib/settings";

/**
 * Le rythme qui gouverne un projecteur : celui de la partie, s'il y en a un.
 *
 * Il était réglé par appareil, et il divisait une horloge PARTAGÉE : deux
 * joueurs aux rythmes différents n'étaient donc jamais sur le même temps du
 * scénario. Entre « Rapide » (0,62) et « Posé » (1,4), l'un lisait deux fois
 * plus loin dans la carte que l'autre — et comme c'est l'hôte qui passe à la
 * question suivante, quand SON écran a fini, l'autre perdait la fin de chaque
 * carte. Le commentaire du réglage promettait l'inverse : « un joueur pressé
 * arrive au bout avant l'autre et l'attend ». Personne n'attendait.
 *
 * Le rythme appartient donc à la partie, posé par qui lance le projecteur —
 * « quelqu'un doit donner le rythme d'une séance qu'on regarde à deux ».
 *
 * Le réglage d'appareil reste le repli, et c'est lui qui sert partout où le
 * projecteur se regarde seul : le banc d'essai, le mode debug, et les duels
 * d'avant cette colonne.
 */
export function rythmeDuProjecteur(deLaPartie: string | null | undefined, deLAppareil: Tempo): Tempo {
  return estTempo(deLaPartie) ? deLaPartie : deLAppareil;
}
