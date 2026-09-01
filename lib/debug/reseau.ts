"use client";

/**
 * Le brouilleur de réseau du mode debug.
 *
 * On a écrit un sondage qui ralentit, une bande qui prévient, une reprise
 * automatique — et rien pour les voir autrement qu'en débranchant vraiment le
 * Wi-Fi, ce qu'on ne fait qu'une fois. Ceci enveloppe `window.fetch` et lui
 * applique ce qu'on lui demande : du retard, des échecs, ou le silence complet.
 *
 * Ce n'est pas un outil de mesure, c'est un outil de mise en scène : il sert à
 * regarder le jeu se comporter mal, pas à chiffrer quoi que ce soit.
 *
 * Réservé au mode debug, mais la garde qui compte est ailleurs : rien ici
 * n'est installé tant que personne ne l'installe, et l'écran qui le fait est
 * fermé aux comptes de démonstration.
 */

export interface ReglageReseau {
  /** Retard ajouté à chaque requête, en millisecondes. */
  latenceMs: number;
  /** Part des requêtes qui échouent, entre 0 et 1. */
  perte: number;
  /** Coupe tout : chaque requête rejette, comme hors ligne. */
  coupe: boolean;
}

export const RESEAU_NORMAL: ReglageReseau = { latenceMs: 0, perte: 0, coupe: false };

/** Ce à quoi le brouilleur s'applique. Le reste de la page ne doit pas en souffrir. */
const CIBLE = "/api/";

type Fetch = typeof fetch;
let dOrigine: Fetch | null = null;

function attendre(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Installe — ou retire — le brouilleur.
 *
 * Idempotent : appelé deux fois, il n'empile pas deux enveloppes. La fonction
 * d'origine est gardée à part et remise telle quelle au retrait, de sorte
 * qu'une session de mise au point ne laisse rien derrière elle.
 */
export function reglerReseau(reglage: ReglageReseau): void {
  if (typeof window === "undefined") return;
  const normal = !reglage.coupe && reglage.latenceMs === 0 && reglage.perte === 0;

  if (normal) {
    if (dOrigine) {
      window.fetch = dOrigine;
      dOrigine = null;
    }
    return;
  }

  const vrai = dOrigine ?? window.fetch;
  dOrigine = vrai;

  window.fetch = async (entree: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof entree === "string" ? entree : entree instanceof URL ? entree.href : entree.url;
    if (!url.includes(CIBLE)) return vrai(entree, init);

    if (reglage.latenceMs > 0) await attendre(reglage.latenceMs);
    if (reglage.coupe || Math.random() < reglage.perte) {
      // Le même rejet qu'une coupure réelle : c'est ce que le sondage attrape.
      throw new TypeError("NetworkError: brouillage de mise au point");
    }
    return vrai(entree, init);
  };
}

/** Vrai si une enveloppe est en place — de quoi ne pas mentir sur l'état de l'écran. */
export function reseauBrouille(): boolean {
  return dOrigine !== null;
}
