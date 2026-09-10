/**
 * Le réglage en cours sur le Banc, gardé sur l'appareil.
 *
 * On règle une sensation par petites touches, sur une soirée. Un rechargement
 * — et `next dev` en provoque un dès qu'on touche un fichier — ne doit pas
 * renvoyer au profil de départ et faire perdre l'heure passée.
 *
 * C'est un BROUILLON, pas un profil : il ne quitte jamais le navigateur et le
 * jeu ne le lit pas. Ce qu'on veut garder passe par « Enregistrer », qui écrit
 * un fichier dans profils-reveal/.
 *
 * C'est un MAGASIN et non une simple paire lire/écrire, pour la même raison
 * que lib/settings.ts : le composant le lit par `useSyncExternalStore`, qui
 * exige un instantané stable et rend la valeur du serveur au premier passage.
 * Lire le stockage dans un `useState` initial casserait l'hydratation ; le
 * lire dans un effet ferait cascader les rendus (voir lib/use-reglage.ts, où
 * le même piège a déjà coûté une erreur en production).
 */
import { fusionner, type ReglageReveal } from "@/lib/reveal/reglage";

export const CLE_BROUILLON = "banc-reveal-brouillon";

const abonnes = new Set<() => void>();
/** L'instantané doit être stable d'un rendu à l'autre, d'où le cache. */
let cache: string | null = null;
let lu = false;

function prevenir(): void {
  for (const f of abonnes) f();
}

export function sAbonnerAuBrouillon(f: () => void): () => void {
  abonnes.add(f);
  return () => {
    abonnes.delete(f);
  };
}

/** Le brouillon sérialisé, ou null. Rendre la CHAÎNE et non l'objet : deux objets égaux mais distincts feraient boucler React. */
export function instantaneBrouillon(): string | null {
  if (!lu) {
    lu = true;
    try {
      cache = window.localStorage.getItem(CLE_BROUILLON);
    } catch {
      // Stockage refusé (navigation privée, réglage du navigateur) : le Banc
      // marche sans, il ne garde simplement rien d'une visite à l'autre.
      cache = null;
    }
  }
  return cache;
}

/** Sur le serveur il n'y a pas de brouillon, et c'est ce que React doit voir au premier rendu. */
export const instantaneServeur = (): string | null => null;

/** Relit une chaîne de brouillon, assainie — elle a pu être écrite par une version antérieure du Banc. */
export function depuisBrouillon(brut: string | null): ReglageReveal | null {
  if (!brut) return null;
  try {
    return fusionner(JSON.parse(brut));
  } catch {
    return null;
  }
}

export function ecrireBrouillon(reglage: ReglageReveal): void {
  const brut = JSON.stringify(reglage);
  cache = brut;
  lu = true;
  try {
    window.localStorage.setItem(CLE_BROUILLON, brut);
  } catch {
    /* même raison qu'au-dessus : le réglage vit dans l'état de React. */
  }
  prevenir();
}

export function oublierBrouillon(): void {
  cache = null;
  lu = true;
  try {
    window.localStorage.removeItem(CLE_BROUILLON);
  } catch {
    /* même raison */
  }
  prevenir();
}
