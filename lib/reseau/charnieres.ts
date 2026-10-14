"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DELAI_MAX_MS, delaiApres, demarrerSondage, estHorsLigne, estUnePanneDuServeur, type Horloge } from "@/lib/reseau/sondage";

/**
 * Le plus long délai qu'une charnière légitime puisse demander.
 *
 * Le pire cas légitime de `prochainDelaiDeRoyale` (royale.ts) tient dans les
 * trois minutes, et c'est bien plus que ce que les crans de
 * l'interface laissent croire. Ce qui borne un chrono n'est pas
 * `TIMER_OPTIONS` (30 s au plus long) mais `BORNES.chrono.max` — soixante
 * secondes, écrites dans lib/duel/bornes.ts parce que « la création est une
 * action serveur » : une adresse qu'on appelle à la main avec la valeur qu'on
 * veut, ramenée dans les bornes et pas dans les crans.
 *
 * Le compte, depuis cette base : `questionTimerSeconds` sert le chrono réglé
 * aux parties d'aujourd'hui, mais une royale créée avant le 30 septembre 2026
 * se joue jusqu'au bout avec son chrono étiré, jusqu'à deux fois et demie la
 * base sur les questions longues (lib/duel/scoring.ts) — donc 150 000 ms au
 * pire, le plus long des deux. Ajoutés la marge (300 ms), la gigue maximale (2 699 ms, soit
 * `AVANCE_DU_MENEUR_MS` + `GIGUE_DE_CHARNIERE_MS` - 1) et l'écoulé le plus
 * négatif possible pendant la révélation et la lecture de l'énoncé (environ
 * -38 400 ms, quel que soit l'effectif — 1 000 ms de volet d'entrée
 * (`PASSAGE_D_ENTREE_MS`), 28 200 ms de la plus longue révélation de la bonne
 * réponse (`DUREE_MAX_DE_REVELATION_MS` : la trappe, ses deux mots de la fin
 * et une feinte), 1 000 ms pour le volet de sortie (`TEMPS_DE_SORTIE_MS`), et
 * 8 200 ms de lecture plafonnée par `FRAPPE_MAX_MS`), le pire cas atteint
 * 191 399 ms. Le test
 * « garde le plafond au-dessus du pire délai légitime », dans
 * charnieres.test.ts, recompose ce nombre à partir de ces mêmes fonctions et
 * constantes — `BORNES.chrono.max` comprise — plutôt que de le coder en dur.
 *
 * CE CALCUL-CI, EN PROSE, NE L'EST PAS : cette inégalité tolère plus de
 * soixante secondes de marge, donc un `questionTimerSeconds`, un `plafondDe("royale")`,
 * le temps de sortie, un `DUREE_MAX_DE_REVELATION_MS`,
 * un `PASSAGE_D_ENTREE_MS` ou des constantes de frappe qui bougent la laisseraient verte pendant que le
 * chiffre écrit plus haut deviendrait faux, sans un mot — et une marge élargie
 * rend cette dérive silencieuse plus probable, pas moins. Un second test, canari
 * celui-là, épingle le même calcul à l'ÉGALITÉ (191 399 ms aujourd'hui) : lui
 * seul rougit si l'une de ces constantes change, et c'est le signal qu'il faut
 * réécrire cette docstring à la main plutôt qu'un défaut à corriger dans le
 * code. Il a fait son travail trois fois de suite sur la refonte de la royale :
 * 165 199 quand le balayage a été borné, 166 299 quand la révélation a été
 * réservée devant lui, 172 199 quand le mode a appris à respirer, 173 399 quand
 * on l'a encore ralenti, 180 799 quand la roulette, la poursuite, le salut et
 * les passages ont pris leur temps, 90 799 quand le chrono a cessé de s'étirer,
 * 89 999 quand les passages ont perdu deux secondes et attendu d'être rouverts,
 * 179 999 quand les parties d'avant ont gardé leur chrono étiré, 190 399 quand
 * la trappe a remplacé la roulette, 182 399 quand la grille a cessé de balayer,
 * 179 399 quand elle a disparu, 182 399 quand la trappe a dit l'information
 * puis l'astuce, 181 199 quand les volets ont perdu six dixièmes chacun,
 * 184 199 quand une question sur quatre a gagné sa feinte, 191 399 quand le
 * mot de la fin a pris deux fois plus de temps pour se lire — et c'est chaque
 * fois cette phrase-ci qu'il a fallu réécrire.
 *
 * Quatre minutes laissent donc une marge d'une minute, sans
 * s'approcher de 2^31 - 1 ms (~24,8 jours), au-delà duquel `setTimeout` part
 * immédiatement dans les moteurs réels. ÉLARGIR PLUTÔT QUE BORNER LE CHRONO
 * D'UNE ROYALE, et c'est un choix : borner le chrono serait une restriction de
 * produit qu'on paierait pour toujours, alors que cette garde n'existe que
 * pour attraper un délai absurde — une confusion secondes/millisecondes, un
 * appelant cassé —, pas pour discipliner un réglage légitime.
 *
 * Un plafond rogné en dessous du pire cas ne romprait rien brutalement : le
 * client demanderait juste trop tôt. Le tour visé ne serait pas encore fermé,
 * et la route de royale répondrait alors « pas-encore » — dont le `dansMs`,
 * sur une question pas encore due, rend la charnière visée : le client
 * repartirait donc pour l'attente qu'on vient de lui rogner, et la demande de
 * trop serait la seule perte. C'était plus cher avant que cette branche ne
 * vise la charnière : le repli d'arbitrage lui répondait « dans quatre
 * secondes », et il redemandait à ce rythme jusqu'à la fin de la question.
 */
export const PLAFOND_DE_CHARNIERE_MS = 240_000;

/**
 * Le plus court délai qu'on impose entre deux tours à charnières.
 *
 * PAS le plancher de `prochainDelaiDeRoyale` (`Math.max(1, …)`, dans
 * royale.ts) : les deux ne répondent pas de la même question. Celui-là dit
 * « le plus tôt possible » — une fonction pure, testée là-bas, qui ne sait
 * rien de ce que coûte d'y répondre. Celui-ci dit ce que « le plus tôt »
 * coûte une fois rejoué en boucle : à 1 ms, une charnière durablement en
 * retard réussirait à CHAQUE tour — `echecs` resterait à 0, le repli
 * exponentiel de sondage.ts n'entrerait donc jamais en jeu — et martèlerait
 * indéfiniment, pour cinquante clients à la fois, une base Turso en offre
 * gratuite au moment précis où le serveur est déjà en peine. Cent
 * millisecondes restent inaperçues pour qui joue.
 */
export const PLANCHER_DE_CHARNIERE_MS = 100;

/**
 * Combien de temps avant de reparler au serveur, une fois la dernière réponse
 * connue.
 *
 * Extrait du crochet pour rester testable : ce calcul ne dépend que de ces
 * trois valeurs, rien de React n'y entre.
 *
 * Un échec réseau et une charnière ratée ne sont pas la même chose, et c'est
 * ce qui permet de garder la boucle de sondage.ts telle quelle. Le premier
 * (`echecs > 0`) veut le repli exponentiel : le serveur ne répond pas, le
 * marteler n'aide personne, et l'appelant n'est pas consulté. La seconde est
 * une RÉPONSE — « pas encore » — qui dit elle-même dans combien de temps
 * redemander ; mais elle vient d'un appelant qui n'a pas encore d'écran, à
 * partir d'une charge dont la forme varie selon l'état de la partie — une
 * résolution porte un `elapsedMs`, un « pas encore » n'en porte pas — et une
 * soustraction sur un champ absent rend `NaN`. Deux gardes, donc, sur cette
 * seconde valeur :
 *
 * - **non fini** (`NaN`, `Infinity`, `-Infinity`) : la valeur ne se lit pas
 *   comme un délai. On la remplace par `DELAI_MAX_MS`, une valeur
 *   délibérément distinctive — ni celle du salon (`CADENCE_DU_SALON_MS`), ni
 *   le rythme ordinaire (`DELAI_NORMAL_MS`) — pour qu'un appelant cassé se
 *   VOIE plutôt que de se confondre avec un fonctionnement normal ;
 * - **hors bornes** : en dessous de `PLANCHER_DE_CHARNIERE_MS` ou au-dessus de
 *   `PLAFOND_DE_CHARNIERE_MS`, la valeur est ramenée à la borne la plus
 *   proche plutôt que transmise telle quelle à `setTimeout`.
 */
export function delaiDeCharniere<T>(
  echecs: number,
  recu: T | null,
  prochainDelaiMs: (recu: T | null, echecs: number) => number,
): number {
  if (echecs > 0) return delaiApres(echecs);
  const propose = prochainDelaiMs(recu, echecs);
  if (!Number.isFinite(propose)) return DELAI_MAX_MS;
  return Math.min(PLAFOND_DE_CHARNIERE_MS, Math.max(PLANCHER_DE_CHARNIERE_MS, propose));
}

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
): { horsLigne: boolean; panneServeur: boolean; rafraichir: () => void } {
  const [echecs, setEchecs] = useState(0);
  // La cause du dernier échec, pour le mot du bandeau — voir estUnePanneDuServeur.
  const [panne, setPanne] = useState(false);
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
    // Le numéro de génération de demarrerSondage protège la PROGRAMMATION du
    // prochain tour — il empêche une chaîne périmée de reprogrammer le sien —
    // mais il vit dans tour(), pas dans sonder(). Or c'est sonder() qui
    // applique la charge, PENDANT le await, avant que ce contrôle n'ait eu
    // lieu : une requête plus lente qu'une reprise déclenchée entretemps
    // écraserait donc l'écran avec un tour plus ancien après que le plus
    // récent a déjà appliqué le sien — et à une requête par question, l'image
    // fausse durerait une question entière, dans un mode où rater un tour
    // élimine. Ce jeton local referme ce trou précis, à l'intérieur même de
    // sonder().
    let compteurDeSonde = 0;
    const horloge: Horloge = {
      planifier: (action, delaiMs) => window.setTimeout(action, delaiMs),
      annuler: (id) => window.clearTimeout(id),
    };

    const sonder = async (): Promise<boolean> => {
      const mienne = ++compteurDeSonde;
      try {
        const res = await fetch(dernier.current.url(echecsCourants), { cache: "no-store" });
        if (!res.ok) {
          setPanne(estUnePanneDuServeur(res.status));
          return false;
        }
        const data = (await res.json()) as T;
        if (mienne !== compteurDeSonde) return true; // périmée : ni recu.current, ni appliquer()
        recu.current = data;
        dernier.current.appliquer(data);
        return true;
      } catch {
        // Hors ligne, serveur injoignable, réponse illisible : trois façons de
        // ne pas savoir, une seule conduite à tenir.
        setPanne(false);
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
      (n) => delaiDeCharniere(n, recu.current, dernier.current.prochainDelaiMs),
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
  return { horsLigne: estHorsLigne(echecs), panneServeur: estHorsLigne(echecs) && panne, rafraichir };
}
