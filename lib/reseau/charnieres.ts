"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { delaiApres, demarrerSondage, estHorsLigne, type Horloge } from "@/lib/reseau/sondage";

/**
 * Le sondage du Battle Royale : on ne parle au serveur qu'aux charnières.
 *
 * Voisin de useSondage, et non un second mode de celui-ci. Ce qui change
 * n'est pas la boucle — elle sert telle quelle — mais QUI décide du prochain
 * rendez-vous : ici l'appelant, à partir de ce qu'il vient de recevoir. Le
 * chrono d'une question étant fixe, le client connaît l'heure de sa fin dès
 * qu'il la reçoit ; il n'a donc rien à demander entre-temps.
 *
 * **Un seul crochet pour le salon et la partie.** Deux qu'on démonterait au
 * passage waiting → playing recréeraient exactement la course que le numéro
 * de génération a été écrit pour tuer (voir sondage.ts). Le salon rend
 * simplement la cadence ordinaire : rien ne date l'arrivée du trente-septième
 * joueur ni le clic « Lancer » de l'hôte, il n'y a pas de charnière à viser.
 *
 * `url` est une fonction de deux raisons : la charnière demande `?tour=n`, et
 * n change à chaque question ; et après quelques échecs, un écran peut
 * préférer redemander l'état vivant plutôt qu'un tour qui n'existe peut-être
 * plus.
 */
export function useSondageAuxCharnieres<T>(
  url: (echecs: number) => string,
  appliquer: (recu: T) => void,
  /** Relu après chaque réponse. Jamais négatif, jamais nul. */
  prochainDelaiMs: (recu: T | null, echecs: number) => number,
  actif: boolean,
): { horsLigne: boolean; rafraichir: () => void } {
  const [echecs, setEchecs] = useState(0);
  // Ces trois-là sont des flèches recréées à chaque rendu : les garder dans
  // une référence évite de redémarrer le sondage à chaque fois — et un
  // sondage qui redémarre à chaque rendu rate toutes ses charnières.
  const dernier = useRef({ url, appliquer, prochainDelaiMs });
  useEffect(() => {
    dernier.current = { url, appliquer, prochainDelaiMs };
  });

  const recu = useRef<T | null>(null);
  const reprendre = useRef<() => void>(() => {});

  useEffect(() => {
    if (!actif) return;
    let echecsCourants = 0;
    const horloge: Horloge = {
      planifier: (action, delaiMs) => window.setTimeout(action, delaiMs),
      annuler: (id) => window.clearTimeout(id),
    };

    const sonder = async (): Promise<boolean> => {
      try {
        const res = await fetch(dernier.current.url(echecsCourants), { cache: "no-store" });
        if (!res.ok) return false;
        const data = (await res.json()) as T;
        recu.current = data;
        dernier.current.appliquer(data);
        return true;
      } catch {
        // Hors ligne, serveur injoignable, réponse illisible : trois façons de
        // ne pas savoir, une seule conduite à tenir.
        return false;
      }
    };

    const boucle = demarrerSondage(
      sonder,
      (n) => {
        echecsCourants = n;
        setEchecs(n);
      },
      horloge,
      (n) => {
        // Un échec de réseau et une charnière ratée ne sont pas la même
        // chose, et c'est ce qui permet de garder cette boucle. Le premier
        // veut le repli exponentiel : le serveur ne répond pas, le marteler
        // n'aide personne. La seconde est une RÉPONSE — « pas encore » — qui
        // dit elle-même dans combien de temps redemander.
        if (n > 0) return delaiApres(n);
        // L'appelant fournit ce délai à partir d'une charge dont la forme
        // varie selon l'état de la partie — une résolution porte un
        // `elapsedMs`, un « pas encore » n'en porte pas — et une soustraction
        // sur un champ absent rend NaN. `setTimeout(NaN)` se déclenche
        // immédiatement : un délai mal formé redéclenche donc le martèlement
        // que cette boucle existe pour empêcher. Ce crochet n'ayant aucun
        // test, un tel défaut vivrait sans rien pour le signaler ; on retombe
        // ici sur le rythme ordinaire plutôt que de transmettre une valeur
        // qui ne se lit pas comme un délai.
        const propose = dernier.current.prochainDelaiMs(recu.current, n);
        return Number.isFinite(propose) ? Math.max(1, propose) : delaiApres(0);
      },
    );
    reprendre.current = () => boucle.reprendre();

    // Le navigateur sait avant nous que la connexion est revenue, et le
    // retour sur l'onglet est le moment où l'on regarde. « Reprendre », ici,
    // veut dire recalculer : la boucle refait un tour, et le délai suivant
    // sera celui de la charnière vue d'aujourd'hui, pas de celle d'avant le gel.
    const auRetour = () => {
      if (document.visibilityState === "hidden") return;
      boucle.reprendre();
    };
    window.addEventListener("online", auRetour);
    document.addEventListener("visibilitychange", auRetour);

    return () => {
      boucle.arreter();
      reprendre.current = () => {};
      window.removeEventListener("online", auRetour);
      document.removeEventListener("visibilitychange", auRetour);
    };
  }, [actif]);

  const rafraichir = useCallback(() => reprendre.current(), []);
  return { horsLigne: estHorsLigne(echecs), rafraichir };
}
