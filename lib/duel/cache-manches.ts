/**
 * La note d'une manche terminée, gardée en mémoire de processus.
 *
 * Un match de Playoffs est une suite de duels ordinaires, et sa salle sonde
 * l'état une fois par seconde et par joueur. Chaque sondage rechargeait les
 * réponses de **toutes** les manches déjà jouées et rejouait leur score : sur
 * un BO7 en fin de match, cent quarante réponses relues et renotées chaque
 * seconde, pour un verdict qui ne changera plus.
 *
 * Il ne changera plus, et c'est ce qui rend ce cache sûr : les réponses d'une
 * manche ne s'écrivent que pendant qu'elle est `playing` — `submitDuelAnswer`
 * et `stakeDuelAnswer` le vérifient tous les deux — et l'arbitre engage de
 * force les réponses muettes *avant* de basculer la session en `finished`
 * (voir lib/duel/arbitre.ts). Une session lue `finished` a donc ses réponses
 * définitives.
 *
 * Pas de durée de vie, donc, contrairement au cache des questions : il n'y a
 * rien à attendre d'une relecture. Seulement un plafond, pour qu'un processus
 * qui vit longtemps ne garde pas la note de tous les matchs jamais joués.
 */

export interface MancheNotee {
  hostPoints: number;
  guestPoints: number;
  hostCorrect: number;
  guestCorrect: number;
  hostBestCombo: number;
  guestBestCombo: number;
  winner: "host" | "guest" | "draw";
}

/** De quoi tenir une vingtaine de matchs simultanés ; au-delà, la plus ancienne sort. */
export const MANCHES_GARDEES = 500;

const cache = new Map<string, MancheNotee>();

/** Ce qu'on a déjà noté, parmi les manches demandées — les autres restent à charger. */
export function manchesEnCache(sessionIds: string[]): Map<string, MancheNotee> {
  const trouvees = new Map<string, MancheNotee>();
  for (const id of sessionIds) {
    const note = cache.get(id);
    if (note) trouvees.set(id, note);
  }
  return trouvees;
}

export function mettreEnCacheManche(sessionId: string, note: MancheNotee): void {
  cache.set(sessionId, note);
  // Map garde l'ordre d'insertion : la première clé est la plus ancienne.
  while (cache.size > MANCHES_GARDEES) {
    const plusAncienne = cache.keys().next().value;
    if (plusAncienne === undefined) break;
    cache.delete(plusAncienne);
  }
}

/** Pour les tests, et pour le jour où l'on voudra forcer une relecture. */
export function viderCacheManches(): void {
  cache.clear();
}
