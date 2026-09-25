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

/**
 * Le réglage, gardé pour l'onglet.
 *
 * Remplacer `fetch` ne vaut que pour la page où on l'a fait : la page de la
 * partie, chargée ensuite, repartait avec le `fetch` d'origine — et le panneau
 * retirait de toute façon son enveloppe en se démontant. Le brouilleur ne
 * pouvait donc atteindre aucune partie. Gardé dans le sessionStorage, le
 * réglage suit l'onglet d'une page à l'autre et survit au rechargement ;
 * BrouilleurReseau (components/debug/brouilleur-reseau.tsx) le réinstalle à
 * chaque chargement.
 *
 * sessionStorage plutôt que localStorage : le brouillage ne doit pas survivre
 * à la fermeture de l'onglet — c'est exactement le réglage qu'on oublie.
 */
const CLE = "debug-reseau";
/** Prévient la bande d'avertissement qu'un réglage a changé dans cette page. */
export const EVENEMENT_RESEAU = "debug:reseau";

export function reseauMemorise(): ReglageReseau {
  try {
    const brut = window.sessionStorage.getItem(CLE);
    if (!brut) return RESEAU_NORMAL;
    const r = JSON.parse(brut) as Partial<ReglageReseau>;
    return {
      latenceMs: Math.max(0, Math.min(10_000, Number(r.latenceMs) || 0)),
      perte: Math.max(0, Math.min(1, Number(r.perte) || 0)),
      coupe: r.coupe === true,
    };
  } catch {
    return RESEAU_NORMAL;
  }
}

/** Applique ET retient : c'est ce que le panneau et la bande appellent. */
export function brouillerReseau(reglage: ReglageReseau): void {
  reglerReseau(reglage);
  try {
    const normal = !reglage.coupe && reglage.latenceMs === 0 && reglage.perte === 0;
    if (normal) window.sessionStorage.removeItem(CLE);
    else window.sessionStorage.setItem(CLE, JSON.stringify(reglage));
  } catch {
    // Stockage indisponible : le brouillage vaut pour cette page seulement.
  }
  window.dispatchEvent(new Event(EVENEMENT_RESEAU));
}
