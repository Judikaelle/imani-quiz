/**
 * Les passages d'écran du Battle Royale, hors React.
 *
 * Deux instants changent d'écran à chaque question, et un passage couvre
 * chacun :
 *
 * 1. **L'entrée** — la fin du chrono, vers la bonne réponse. Son instant
 *    n'est PAS connu d'avance : l'écran change à l'arrivée de la charge de
 *    charnière, 300 à 2 700 ms après le chrono selon la gigue du joueur. Le
 *    passage part donc au chrono, TIENT FERMÉ jusqu'à l'arrivée, et c'est sa
 *    réouverture qui lance la révélation. Le voile d'avant était centré sur
 *    la fin du chrono : il couvrait la dernière seconde et demie de question,
 *    se rouvrait sur une question figée, puis la réponse tombait d'un coup
 *    quand la charge arrivait.
 * 2. **La sortie** — la fin de la trappe, vers la question suivante. Son
 *    instant est CONNU (la même horloge date la question suivante) : le
 *    passage se joue entier AVANT lui, et finit de se rouvrir à l'instant
 *    exact où la lecture de la question commence. Il se jouait à la fin d'une
 *    grille, retirée le 10 octobre 2026 (`TEMPS_DE_SORTIE_MS`, royale.ts).
 *
 * DANS LES DEUX SENS, L'ÉCRAN QUI ARRIVE NE DÉMARRE QU'UNE FOIS DÉCOUVERT. Il
 * est posé sous le passage à la bascule, immobile, et ne part — la trappe,
 * l'énoncé qui s'écrit — qu'à la fin de la réouverture (`ouvertMs`). Il
 * partait à la bascule : la roulette d'alors tournait sous le voile qui remontait,
 * l'énoncé s'écrivait dessous, et on en ratait la première seconde.
 *
 * Trois façons de passer, au choix du joueur (lib/animations.ts). Ce ne sont
 * que des habits : la bascule tombe au même instant quel que soit le
 * passage, c'est ce qui permet de les laisser choisir par appareil sans rien
 * désaccorder entre les joueurs.
 *
 * IL Y EN AVAIT QUATRE. L'iris — un cercle qui se refermait sur sa figure —
 * a été retiré le 10 octobre 2026 à la demande de Pierre, et le voile doré,
 * le passage d'origine, est devenu celui par défaut. Un appareil qui avait
 * choisi l'iris retombe sur le voile (`readPassage`, lib/settings.ts).
 *
 * Tout ce qui décide vit ici et se teste ; le composant ne fait que peindre
 * la phase qu'on lui donne.
 */

export type PassageId = "rideau" | "voile" | "travelling";

export interface ProfilDePassage {
  /** Le temps qu'il met à se fermer. */
  fermeMs: number;
  /** Le temps qu'il tient fermé, au moins. */
  tientMs: number;
  /** Le temps qu'il met à se rouvrir. */
  ouvreMs: number;
}

/**
 * Les durées des trois passages.
 *
 * PLUS COURTES DE DEUX SECONDES QUE LES MAQUETTES, et c'est une demande : le
 * voile des maquettes du 29 septembre 2026 durait 3,6 s, et il se joue deux
 * fois par question. Il tient maintenant en 1,6 s — les mêmes proportions,
 * 40 % pour monter, 20 % tenu, 40 % pour repartir. Aucun autre ne le dépasse :
 * la réserve du serveur est commune à la table (`PASSAGE_D_ENTREE_MS`), et un
 * seul passage plus long allongerait chaque question pour tout le monde.
 *
 * - Le **voile** : 1,6 s — il monte en 640 ms, tient 320 ms, repart en 640 ms.
 * - Le **rideau** : 1,6 s — les pans se ferment en 620 ms, tiennent 280 ms sur
 *   le médaillon, se rouvrent en 700 ms.
 * - Le **travelling** : un fondu enchaîné d'une seconde, sans rien qui ferme.
 */
export const PROFILS_DE_PASSAGE: Record<PassageId, ProfilDePassage> = {
  voile: { fermeMs: 640, tientMs: 320, ouvreMs: 640 },
  rideau: { fermeMs: 620, tientMs: 280, ouvreMs: 700 },
  travelling: { fermeMs: 0, tientMs: 0, ouvreMs: 1_000 },
};

/** La durée entière d'un passage : fermé, tenu, rouvert. */
export function dureeDuPassage(profil: ProfilDePassage): number {
  return profil.fermeMs + profil.tientMs + profil.ouvreMs;
}

/**
 * Combien de temps un passage d'entrée attend une charge qui n'arrive pas.
 *
 * Un rideau fermé qui attend un réseau tombé cacherait l'écran pour de bon :
 * passé ce délai, il se rouvre sur la question figée, et le bandeau hors ligne
 * dit le reste. La charge, si elle finit par arriver, change l'écran sans
 * passage.
 */
export const TENUE_MAX_MS = 6_000;

export type PhaseDePassage = "ferme" | "tient" | "ouvre";

export interface EtatDePassage {
  /** Ce que le passage montre, ou null s'il n'y a rien à l'écran. */
  phase: PhaseDePassage | null;
  /** Depuis quand la phase court — de quoi remettre une animation CSS à l'heure. */
  depuisPhaseMs: number;
  /** Le nouvel écran est-il là, sous le passage ? */
  basculee: boolean;
  /** L'instant de la bascule, sur le même repère que le temps donné — null tant qu'il n'est pas connu. */
  basculeMs: number | null;
  /**
   * L'instant où le passage a fini de se rouvrir : le nouvel écran est
   * entièrement découvert, et c'est là qu'il démarre. Même repère, null tant
   * qu'il n'est pas connu.
   */
  ouvertMs: number | null;
}

const RIEN: EtatDePassage = { phase: null, depuisPhaseMs: 0, basculee: false, basculeMs: null, ouvertMs: null };

/** Les trois phases posées bout à bout, et où `t` tombe dedans. */
function phaseEntre(t: number, debut: number, finFerme: number, finTenue: number, finOuvre: number) {
  if (t < debut || t >= finOuvre) return { phase: null, depuisPhaseMs: 0 };
  if (t < finFerme) return { phase: "ferme" as const, depuisPhaseMs: t - debut };
  if (t < finTenue) return { phase: "tient" as const, depuisPhaseMs: t - finFerme };
  return { phase: "ouvre" as const, depuisPhaseMs: t - finTenue };
}

/**
 * Le passage de la fin du chrono vers la bonne réponse.
 *
 * `t` se compte depuis la fin du chrono, sur l'horloge de ce joueur.
 * `arriveeMs` est le `t` auquel la charge est arrivée, null avant.
 *
 * LA BASCULE ATTEND LES DEUX : la fermeture complète (plus son temps tenu) ET
 * la charge. Tant que la charge manque, le passage tient fermé ; passé
 * `TENUE_MAX_MS`, il se rouvre sur la question figée plutôt que de cacher
 * l'écran pour de bon — et une charge encore plus tardive bascule alors sans
 * passage, là où elle tombe.
 */
export function passageDEntree(profil: ProfilDePassage, t: number, arriveeMs: number | null): EtatDePassage {
  const finFerme = profil.fermeMs;
  const abandon = profil.fermeMs + profil.tientMs + TENUE_MAX_MS;

  if (arriveeMs !== null && arriveeMs >= abandon) {
    // Le passage s'est rouvert de lui-même sur la question figée : l'écran
    // change là où la charge tombe, et démarre aussitôt — ou, si elle tombe
    // pendant cette réouverture, une fois celle-ci finie.
    const { phase, depuisPhaseMs } = phaseEntre(t, 0, finFerme, abandon, abandon + profil.ouvreMs);
    return {
      phase,
      depuisPhaseMs,
      basculee: t >= arriveeMs,
      basculeMs: arriveeMs,
      ouvertMs: Math.max(arriveeMs, abandon + profil.ouvreMs),
    };
  }

  const finTenue = arriveeMs === null ? abandon : Math.max(profil.fermeMs + profil.tientMs, arriveeMs);
  const { phase, depuisPhaseMs } = phaseEntre(t, 0, finFerme, finTenue, finTenue + profil.ouvreMs);
  if (t < 0) return RIEN;
  return {
    phase,
    depuisPhaseMs,
    basculee: arriveeMs !== null && t >= finTenue,
    basculeMs: arriveeMs !== null ? finTenue : null,
    ouvertMs: arriveeMs !== null ? finTenue + profil.ouvreMs : null,
  };
}

/**
 * Combien de temps avant la question suivante le passage de sortie commence à
 * se fermer : sa durée entière, puisqu'il doit avoir fini de se rouvrir quand
 * la question commence.
 */
export function avanceDeSortie(profil: ProfilDePassage): number {
  return dureeDuPassage(profil);
}

/** La plus grande avance des trois : ce que le temps de sortie doit laisser. */
export const AVANCE_DE_SORTIE_MAX_MS = Math.max(
  ...Object.values(PROFILS_DE_PASSAGE).map((profil) => avanceDeSortie(profil)),
);

/**
 * Le passage de la fin de la trappe vers la question suivante.
 *
 * `t` se compte depuis la fin du temps de sortie (`balayageElapsedMs -
 * dureeBalayageMs`) : zéro est l'instant où la lecture de la question commence,
 * et le passage a fini de se rouvrir à cet instant-là. L'écran bascule sous le
 * passage fermé, au début de la réouverture (`basculeMs`, négatif) : la
 * question y est posée, muette, le temps qu'on la découvre.
 *
 * IL ÉTAIT CENTRÉ SUR ZÉRO, fermé à l'instant du changement : la lecture
 * partait sous le voile, et l'énoncé s'écrivait pendant la seconde et demie où
 * il remontait encore. Le travelling, qui ne ferme rien, fond d'un écran dans
 * l'autre pendant la seconde qui précède.
 */
export function passageDeSortie(profil: ProfilDePassage, t: number): EtatDePassage {
  const debut = -dureeDuPassage(profil);
  const bascule = -profil.ouvreMs;
  const { phase, depuisPhaseMs } = phaseEntre(t, debut, debut + profil.fermeMs, bascule, 0);
  return { phase, depuisPhaseMs, basculee: t >= bascule, basculeMs: bascule, ouvertMs: 0 };
}

/**
 * L'instant où la révélation démarre : une fois le passage d'entrée
 * entièrement rouvert — ni à l'arrivée de la charge, ni à la bascule.
 */
export function departDeRevelation(passage: EtatDePassage): number | null {
  return passage.ouvertMs;
}

/**
 * La révélation est-elle à l'écran ?
 *
 * Posée dès la bascule, sous le passage qui se rouvre — immobile, elle attend
 * d'être découverte —, elle dure ensuite `dureeMs` à partir de son départ.
 */
export function revelationEnCours(passage: EtatDePassage, t: number, dureeMs: number): boolean {
  const depart = departDeRevelation(passage);
  return passage.basculeMs !== null && depart !== null && t >= passage.basculeMs && t < depart + dureeMs;
}
