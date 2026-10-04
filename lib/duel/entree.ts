/**
 * Entrer dans une salle : le code tel qu'on le tape.
 *
 * Ce fichier portait aussi la règle d'entrée du duel et de ses Playoffs —
 * qui entre, qui trouve complet, quelles salles se rejoignent sans code. Le
 * duel est retiré depuis le 4 octobre 2026 ; le Multijoueur a sa propre règle
 * (deciderEntreeMulti, lib/multi/regles.ts), et n'emprunte que celle-ci.
 */

/** Un code tel qu'on le tape : espaces autour, casse au choix. */
export function codeNormalise(brut: string): string {
  return brut.trim().toUpperCase();
}
