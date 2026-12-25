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

/**
 * L'échec vient-il du serveur ? Une réponse 5xx : il a répondu, et c'est lui
 * qui ne va pas.
 *
 * La conduite ne change pas — on réessaie de la même façon, quelle que soit la
 * cause. Le mot, si : le bandeau disait « Connexion perdue » à chaque échec,
 * et le 4 octobre, une base sans sa migration renvoyait des 500 pendant que
 * chacun allait vérifier son réseau. Un refus ou une salle introuvable (4xx)
 * gardent le mot d'avant.
 */
export function estUnePanneDuServeur(statut: number): boolean {
  return statut >= 500 && statut <= 599;
}

/**
 * Le serveur refuse-t-il cette salle à qui sonde ? On n'y est plus : devant une
 * télé, un téléphone retiré du salon lisait « Connexion perdue » et cherchait
 * son wifi (lib/multi/ecran-tele.ts). Dit au même seuil que le bandeau : qui
 * quitte de soi-même peut croiser un relevé refusé avant de changer d'écran.
 */
export function estUnRefus(statut: number): boolean {
  return statut === 403;
}

/**
 * De quoi poser et annuler un rendez-vous. `window` en fournit un ; un test
 * en fournit un autre, qu'il fait avancer à la main.
 */
export interface Horloge {
  planifier(action: () => void, delaiMs: number): number;
  annuler(id: number): void;
}

/**
 * La boucle elle-même, hors de React pour être vérifiable.
 *
 * Elle vivait dans le `useEffect`, et c'est là qu'était le défaut : `reprendre`
 * annulait le rendez-vous puis relançait un tour, alors qu'`annuler` ne peut
 * rien contre une requête **déjà en vol**. La chaîne en attente reprogrammait
 * la sienne en se terminant, la nouvelle aussi, et le sondage se dédoublait —
 * définitivement, et une fois de plus à chaque retour sur l'onglet tombé au
 * mauvais moment. Exactement l'inverse de ce que ce fichier promet : la
 * fenêtre est la plus large quand le réseau rame, c'est-à-dire quand le
 * serveur a le moins besoin qu'on le martèle.
 *
 * D'où le numéro de génération : chaque tour retient le sien, et celui qui
 * revient d'une requête périmée se retire au lieu de reprogrammer. La plus
 * récente chaîne gagne toujours, et il n'y en a jamais qu'une.
 */
export function demarrerSondage(
  sonder: () => Promise<boolean>,
  surEchecs: (echecs: number) => void,
  horloge: Horloge,
  /**
   * Le temps jusqu'au prochain tour. Par défaut `delaiApres` : la période fixe
   * d'hier, et aucun des quatre appelants à toucher.
   *
   * Le Battle Royale le remplace par le temps qui le sépare de sa charnière.
   * Tout le reste de la boucle lui sert tel quel, et surtout le numéro de
   * génération : une charnière ratée et un retour d'onglet se croisent
   * exactement comme le faisaient deux sondages, et c'est lui qui empêche la
   * chaîne de se dédoubler.
   */
  prochainDelai: (echecs: number) => number = delaiApres,
): { reprendre: () => void; arreter: () => void } {
  let vivant = true;
  let generation = 0;
  let minuteur: number | null = null;
  let echecs = 0;

  const tour = async () => {
    const mien = ++generation;
    const ok = await sonder();
    if (!vivant || mien !== generation) return;
    echecs = ok ? 0 : echecs + 1;
    surEchecs(echecs);
    minuteur = horloge.planifier(() => void tour(), prochainDelai(echecs));
  };

  const oublierLeRendezVous = () => {
    if (minuteur !== null) horloge.annuler(minuteur);
    minuteur = null;
  };

  void tour();

  return {
    reprendre: () => {
      if (!vivant) return;
      oublierLeRendezVous();
      void tour();
    },
    arreter: () => {
      vivant = false;
      oublierLeRendezVous();
    },
  };
}

/**
 * Le rendez-vous suivant quand tout va bien, à une cadence choisie — et le
 * ralentissement après un échec, qui ne la raccourcit jamais.
 */
export function delaiACadence(echecs: number, cadenceMs: number = DELAI_NORMAL_MS): number {
  return Math.max(cadenceMs, delaiApres(echecs));
}

export function useSondage<T>(
  url: string,
  appliquer: (data: T) => void,
  actif: boolean,
  /**
   * Le temps entre deux relevés quand tout va bien. Lu à chaque rendez-vous,
   * pas au démarrage : la changer ne relance pas la boucle — voir
   * demarrerSondage, et ce que coûtait de la relancer.
   */
  cadenceMs: number = DELAI_NORMAL_MS,
): { horsLigne: boolean; panneServeur: boolean; refuse: boolean; rafraichir: () => Promise<void> } {
  const [echecs, setEchecs] = useState(0);
  // Une seule garde pour le sondage régulier et les relevés demandés après un
  // geste : voir gardeDeFraicheur.
  const garde = useRef(gardeDeFraicheur());
  // La cause du dernier échec, pour le mot du bandeau — voir estUnePanneDuServeur.
  const [panne, setPanne] = useState(false);
  const [refus, setRefus] = useState(false);
  // `appliquer` est souvent une flèche recréée à chaque rendu : la garder dans
  // une référence évite de redémarrer le sondage à chaque fois.
  const dernier = useRef(appliquer);
  const cadence = useRef(cadenceMs);
  useEffect(() => {
    dernier.current = appliquer;
    cadence.current = cadenceMs;
  });

  const sonder = useCallback(async (): Promise<boolean> => {
    const numero = garde.current.partir();
    try {
      const res = await fetch(url);
      if (!res.ok) {
        setPanne(estUnePanneDuServeur(res.status));
        setRefus(estUnRefus(res.status));
        return false;
      }
      const data = (await res.json()) as T;
      if (garde.current.peutAppliquer(numero)) dernier.current(data);
      return true;
    } catch {
      // Hors ligne, serveur injoignable, réponse illisible : trois façons de
      // ne pas savoir, une seule conduite à tenir.
      setPanne(false);
      setRefus(false);
      return false;
    }
  }, [url]);

  useEffect(() => {
    if (!actif) return;
    const horloge: Horloge = {
      planifier: (action, delaiMs) => window.setTimeout(action, delaiMs),
      annuler: (id) => window.clearTimeout(id),
    };
    const boucle = demarrerSondage(sonder, setEchecs, horloge, (echecs) => delaiACadence(echecs, cadence.current));

    // Le navigateur sait avant nous que la connexion est revenue, et le retour
    // sur l'onglet est le moment où l'on regarde : dans les deux cas on
    // retente sans attendre la fin du délai.
    const reprendre = () => {
      if (document.visibilityState === "hidden") return;
      boucle.reprendre();
    };
    window.addEventListener("online", reprendre);
    document.addEventListener("visibilitychange", reprendre);

    return () => {
      boucle.arreter();
      window.removeEventListener("online", reprendre);
      document.removeEventListener("visibilitychange", reprendre);
    };
  }, [actif, sonder]);

  // Un relevé tout de suite, après un geste — par la même garde que le sondage
  // régulier, pour qu'aucune des deux suites n'écrase l'autre.
  const rafraichir = useCallback(async () => {
    await sonder();
  }, [sonder]);

  return { horsLigne: estHorsLigne(echecs), panneServeur: estHorsLigne(echecs) && panne, refuse: estHorsLigne(echecs) && refus, rafraichir };
}

/**
 * Une réponse ne s'applique que si sa requête est partie après celle de la
 * dernière réponse appliquée.
 *
 * Le relevé lancé après un geste et le sondage régulier couraient chacun de
 * leur côté : le premier parti pouvait revenir le dernier, et ramener l'écran
 * à un état dépassé. `partir` numérote la requête au départ, `peutAppliquer`
 * dit à l'arrivée si elle est encore la plus fraîche.
 */
export function gardeDeFraicheur(): { partir: () => number; peutAppliquer: (numero: number) => boolean } {
  let envoyees = 0;
  let appliquee = 0;
  return {
    partir: () => ++envoyees,
    peutAppliquer: (numero) => {
      if (numero <= appliquee) return false;
      appliquee = numero;
      return true;
    },
  };
}
