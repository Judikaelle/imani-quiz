/**
 * Les règles pures de l'écran du Battle Royale, hors React.
 *
 * Seul endroit de l'écran où le rouge est atteignable : ce dépôt n'a aucun
 * harnais de rendu React, donc tout ce qui resterait dans le composant ne
 * serait gardé par rien. Ce module extrait donc tout ce qui peut l'être — le
 * prochain délai de sondage, l'adresse à interroger, l'avancement du
 * balayage, la ligne de grille — pour que ce soit ici, et pas dans le
 * composant, que la mutation puisse mordre.
 */

import type { JoueurVu } from "@/lib/multi/etat";
import type { ChargeDeRoyale, SortDeJoueur } from "@/lib/multi/resolution";
import { CADENCE_DU_SALON_MS, gigueDeCharniere, prochainDelaiDeRoyale } from "@/lib/multi/royale";
import { estHorsLigne } from "@/lib/reseau/sondage";

/**
 * Dans combien de temps reparler au serveur, une fois cette charge reçue —
 * ou avant la toute première, quand il n'y en a encore aucune.
 *
 * C'est le `prochainDelaiMs` de `useSondageAuxCharnieres` (lib/reseau/
 * charnieres.ts). `delaiDeCharniere` ne l'appelle QUE quand `echecs === 0`,
 * mais peut alors le faire avec `recu === null` — au tout premier montage,
 * avant que la moindre réponse ne soit arrivée. Une fonction qui suppose une
 * charge déjà présente, ou qui lit `charge.resolution.suite.elapsedMs` sans
 * distinguer `charge.quoi`, reçoit `undefined` sur les formes qui n'ont pas
 * ce champ : `undefined - nombre` rend `NaN`, que `delaiDeCharniere`
 * convertit en `DELAI_MAX_MS` (8 s) sans un mot. RIEN NE PLANTERAIT — le
 * mode deviendrait juste trois fois plus bavard, à un rythme qui ressemble à
 * un fonctionnement normal. C'est exactement pour ça que chacune des six
 * formes de `ChargeDeRoyale` (`null` compris) a ici sa propre réponse,
 * plutôt qu'une lecture qui suppose la forme la plus fréquente :
 *
 * - `null` : rien reçu encore, cadence du salon ;
 * - `pas-encore` : le serveur a DÉJÀ calculé ce délai — sa propre charnière,
 *   gigue comprise (voir la docstring de `dansMs`, resolution.ts) — le
 *   redemander ici serait le recalculer en double, avec le risque de
 *   diverger de ce que le serveur a réellement visé ;
 * - `resolution` dont la suite est une `question` : la seule forme qui porte
 *   de quoi viser la PROCHAINE charnière, avec la même formule que le
 *   serveur emploie pour la charnière courante — `prochainDelaiDeRoyale`,
 *   armée de la gigue de CE lecteur pour le tour suivant ;
 * - `resolution` dont la suite est `fin`, `trop-tard`, `introuvable`,
 *   `interdit` : rien à viser, cadence du salon.
 */
export function prochainDelaiDeRoyalePourCharge(charge: ChargeDeRoyale, partieId: string, monUsername: string): number {
  if (charge === null) return CADENCE_DU_SALON_MS;
  switch (charge.quoi) {
    case "pas-encore":
      return charge.dansMs;
    case "resolution": {
      const { suite, tour, meneur } = charge.resolution;
      if (suite.quoi !== "question") return CADENCE_DU_SALON_MS;
      const prochainTour = tour + 1;
      const gigueMs = gigueDeCharniere(partieId, prochainTour, monUsername, meneur === monUsername);
      return prochainDelaiDeRoyale({ quoi: "question", elapsedMs: suite.elapsedMs, limitMs: suite.timerSeconds * 1000 }, gigueMs);
    }
    case "trop-tard":
    case "introuvable":
    case "interdit":
      return CADENCE_DU_SALON_MS;
  }
}

/**
 * L'adresse à interroger : ce tour précis, ou l'état vivant.
 *
 * Seul chemin de sortie d'un 404 sur cette route : `useSondageAuxCharnieres`
 * jette tout ce qui n'est pas 2xx sans le lire (charnieres.ts), donc un
 * `?tour=n` qui ne correspond plus à rien — une course avec `trop-tard`, un
 * tour sauté — resterait un 404 muet aussi longtemps qu'on continuerait à le
 * redemander tel quel. Passé deux échecs, ce module laisse tomber `?tour` :
 * l'état vivant, lui, répond tant que la partie existe. Le seuil n'est pas
 * choisi ici : c'est celui, déjà arrêté, du bandeau hors ligne
 * (`estHorsLigne`, lib/reseau/sondage.ts) — la réutiliser plutôt que
 * recopier `2` évite qu'un futur réglage de l'un dérive de l'autre en
 * silence.
 */
export function urlDeRoyale(partieId: string, tour: number | null, echecs: number): string {
  const base = `/api/royale/${partieId}`;
  if (tour === null || estHorsLigne(echecs)) return base;
  return `${base}?tour=${tour}`;
}

/**
 * Combien d'avatars ont déjà chuté, ce nombre de millisecondes après le
 * départ du balayage.
 *
 * `balayageElapsedMs` NÉGATIF est le cas NORMAL, pas un cas limite : la
 * grille n'a pas commencé à balayer tant que la lecture de l'énoncé
 * précédent n'est pas finie (voir la docstring de `balayageElapsedMs`,
 * resolution.ts), et ce champ passe le plus clair de son temps sous zéro.
 *
 * `Math.min(aBalayer, …)` couvre l'onglet qui revient d'un long gel : un
 * écoulé énorme ne doit pas rendre plus que ce qu'il y a à balayer.
 *
 * PAS de plancher codé en dur sur `balayageElapsedMs` (pas de « au plus
 * -1000 ms ») : l'ancre serveur compte les joueurs encore `enJeu` AVANT le
 * décompte des vies, tandis qu'`ordre` (le nombre à balayer, ici
 * `aBalayer`) ne garde que les présents à la LECTURE de la résolution — un
 * joueur qui ferme son onglet PENDANT le balayage retire une tête d'`ordre`
 * sans changer l'ancre, et creuse l'écart de `cadenceMs` par départ, sans
 * plafond connaissable d'ici. La seule garantie qu'on peut écrire est que le
 * résultat ne descend jamais sous zéro, quelle que soit l'ampleur de cet
 * écart.
 */
export function avatarsTombes(balayageElapsedMs: number, aBalayer: number, cadenceMs: number): number {
  if (aBalayer <= 0) return 0;
  const tombes = Math.floor(balayageElapsedMs / cadenceMs);
  return Math.min(aBalayer, Math.max(0, tombes));
}

/** Une ligne de la grille d'avatars, qu'elle vienne d'une résolution ou de l'état vivant. */
export interface LigneDeGrilleRoyale {
  username: string;
  avatar: string | null;
  /** A fermé l'onglet : ni blessé ni éliminé, absent. */
  abandonne: boolean;
  /** À zéro vie, mais toujours à table : figure grise, aucune animation. */
  spectateur: boolean;
  /**
   * Vient de tomber à zéro sur CE tour : c'est elle qu'on met en scène.
   *
   * Toujours faux pour une ligne venue de `EtatDePartie.joueurs[]` : cette
   * forme-là ne porte pas le tour de l'élimination, donc pas de quoi savoir
   * si elle vient d'arriver ou si elle date de plusieurs tours.
   */
  elimineIci: boolean;
}

/**
 * Normalise une ligne de `ResolutionDeTour.sorts[]` ou de
 * `EtatDePartie.joueurs[]` vers une ligne de grille commune.
 *
 * Les deux portent TOUT LE MONDE, dans l'ordre d'arrivée dans la salle —
 * spectateurs compris — à la différence de `ResolutionDeTour.ordre`, qui ne
 * garde que qui entrait en jeu CE tour (`!abandonne && viesAvant > 0`).
 * Construire la grille à partir d'`ordre`, ou d'un sous-ensemble de `sorts`
 * filtré pareillement, ferait disparaître les spectateurs de l'écran — et
 * regarder est la moitié de ce mode. Cette fonction ne prend donc jamais
 * `ordre` en entrée : lui donner `sorts` ou `joueurs` au complet est ce qui
 * garde ces figures grises visibles.
 *
 * Les deux formes se distinguent sur `elimineIci` : seul `SortDeJoueur` le
 * porte, `JoueurVu` ne sait pas dire QUAND une élimination a eu lieu.
 */
export function ligneDeGrilleRoyale(joueur: SortDeJoueur | JoueurVu): LigneDeGrilleRoyale {
  if ("elimineIci" in joueur) {
    return {
      username: joueur.username,
      avatar: joueur.avatar,
      abandonne: joueur.abandonne,
      spectateur: joueur.spectateur,
      elimineIci: joueur.elimineIci,
    };
  }
  return {
    username: joueur.username,
    avatar: joueur.avatar,
    abandonne: joueur.abandonne,
    spectateur: joueur.elimine,
    elimineIci: false,
  };
}
