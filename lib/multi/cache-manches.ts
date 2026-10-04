import type { LigneDeClassement } from "@/lib/multi/scoring";

/**
 * La note d'une manche de Playoffs à plusieurs, gardée en mémoire de
 * processus — même raisonnement que celle des Playoffs du duel (retirés le
 * 4 octobre 2026), sous une forme différente : un classement à N lignes
 * plutôt que deux scores.
 *
 * La justification tient mot pour mot : la salle d'un match sonde l'état
 * chaque seconde, et sans ce cache chaque sondage rejouerait le barème de
 * toutes les manches déjà jouées. Une manche notée ne change plus — l'arbitre
 * engage de force les réponses muettes avant de faire passer sa `partie` en
 * `finished` (voir arbitrerPartie dans lib/multi/jeu.ts), donc une manche lue
 * `finished` a ses réponses définitives.
 */

export interface MancheNoteeMulti {
  classement: LigneDeClassement[];
  /** null : premier rang partagé — personne ne l'emporte. */
  winner: string | null;
}

/** Même plafond que le duel : de quoi tenir une vingtaine de matchs simultanés. */
export const MANCHES_GARDEES = 500;

const cache = new Map<string, MancheNoteeMulti>();

/** Ce qu'on a déjà noté, parmi les manches (des `partie`, une par manche) demandées. */
export function manchesEnCache(partieIds: string[]): Map<string, MancheNoteeMulti> {
  const trouvees = new Map<string, MancheNoteeMulti>();
  for (const id of partieIds) {
    const note = cache.get(id);
    if (note) trouvees.set(id, note);
  }
  return trouvees;
}

export function mettreEnCacheManche(partieId: string, note: MancheNoteeMulti): void {
  cache.set(partieId, note);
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
