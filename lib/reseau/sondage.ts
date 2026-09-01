"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Le sondage d'un écran de jeu, et ce qu'il fait quand le réseau lâche.
 *
 * Les deux salles — le duel et le match — interrogeaient le serveur toutes les
 * secondes avec `setInterval` et un `if (res.ok)` : une réponse en erreur était
 * ignorée sans un mot, et un `fetch` qui rejette — hors ligne, serveur qui
 * redémarre — partait en rejet non géré. L'écran se figeait sans rien dire, ce
 * qui est indiscernable d'un bug pour qui joue.
 *
 * Trois choses ici, donc :
 *
 * - **rien ne rejette** : l'échec est une valeur, pas une exception ;
 * - **on ralentit** plutôt que de marteler un serveur qui ne répond pas, et on
 *   revient au rythme normal dès la première réponse ;
 * - **on le dit**, mais pas au premier hoquet : une seconde perdue n'est pas
 *   une panne, et une bannière qui clignote à chaque paquet perdu apprend à ne
 *   plus la regarder.
 *
 * Le rendez-vous est reprogrammé après chaque réponse plutôt que posé une fois
 * pour toutes : un intervalle fixe empile les requêtes quand elles traînent,
 * et ne sait pas ralentir.
 */

export const DELAI_NORMAL_MS = 1000;
export const DELAI_MAX_MS = 8000;
/** En dessous, on ne dit rien : c'est un hoquet, pas une panne. */
export const ECHECS_AVANT_ALERTE = 2;

/** Le temps avant la prochaine tentative, qui double à chaque échec. */
export function delaiApres(echecs: number): number {
  if (echecs <= 0) return DELAI_NORMAL_MS;
  return Math.min(DELAI_MAX_MS, DELAI_NORMAL_MS * 2 ** echecs);
}

export function estHorsLigne(echecs: number): boolean {
  return echecs >= ECHECS_AVANT_ALERTE;
}

export function useSondage<T>(url: string, appliquer: (data: T) => void, actif: boolean): { horsLigne: boolean } {
  const [echecs, setEchecs] = useState(0);
  // `appliquer` est souvent une flèche recréée à chaque rendu : la garder dans
  // une référence évite de redémarrer le sondage à chaque fois.
  const dernier = useRef(appliquer);
  useEffect(() => {
    dernier.current = appliquer;
  });

  const sonder = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      dernier.current((await res.json()) as T);
      return true;
    } catch {
      // Hors ligne, serveur injoignable, réponse illisible : trois façons de
      // ne pas savoir, une seule conduite à tenir.
      return false;
    }
  }, [url]);

  useEffect(() => {
    if (!actif) return;
    let vivant = true;
    let minuteur = 0;
    let rates = 0;

    const tour = async () => {
      const ok = await sonder();
      if (!vivant) return;
      rates = ok ? 0 : rates + 1;
      setEchecs(rates);
      minuteur = window.setTimeout(tour, delaiApres(rates));
    };
    void tour();

    // Le navigateur sait avant nous que la connexion est revenue, et le retour
    // sur l'onglet est le moment où l'on regarde : dans les deux cas on
    // retente sans attendre la fin du délai.
    const reprendre = () => {
      if (!vivant || document.visibilityState === "hidden") return;
      window.clearTimeout(minuteur);
      void tour();
    };
    window.addEventListener("online", reprendre);
    document.addEventListener("visibilitychange", reprendre);

    return () => {
      vivant = false;
      window.clearTimeout(minuteur);
      window.removeEventListener("online", reprendre);
      document.removeEventListener("visibilitychange", reprendre);
    };
  }, [actif, sonder]);

  return { horsLigne: estHorsLigne(echecs) };
}
