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
 * 2. **La sortie** — la fin de la grille, vers la question suivante. Son
 *    instant est CONNU (la même horloge date le balayage) : le passage est
 *    centré dessus, fermé à l'instant exact du changement.
 *
 * Quatre façons de passer, au choix du joueur (lib/animations.ts). Ce ne sont
 * que des habits : la bascule tombe au même instant quel que soit le
 * passage, c'est ce qui permet de les laisser choisir par appareil sans rien
 * désaccorder entre les joueurs.
 *
 * Tout ce qui décide vit ici et se teste ; le composant ne fait que peindre
 * la phase qu'on lui donne.
 */

export type PassageId = "rideau" | "voile" | "iris" | "travelling";

export interface ProfilDePassage {
  /** Le temps qu'il met à se fermer. */
  fermeMs: number;
  /** Le temps qu'il tient fermé, au moins. */
  tientMs: number;
  /** Le temps qu'il met à se rouvrir. */
  ouvreMs: number;
}

/**
 * Les durées des quatre passages, reprises des maquettes du 29 septembre 2026.
 *
 * - Le **voile** : 3,6 s — il monte en 40 %, tient 20 %, repart en 40 %.
 * - Le **rideau** : 3,4 s — les pans se ferment en 1,4 s, tiennent 400 ms sur
 *   le médaillon, se rouvrent en 1,6 s.
 * - L'**iris** : 2,6 s — il se referme sur ta figure en une seconde, s'y
 *   attarde 300 ms, se ferme en 200 ms, reste noir 100 ms, puis se rouvre en
 *   une seconde.
 * - Le **travelling** : un fondu enchaîné de 1,4 s, sans rien qui ferme.
 */
export const PROFILS_DE_PASSAGE: Record<PassageId, ProfilDePassage> = {
  voile: { fermeMs: 1_440, tientMs: 720, ouvreMs: 1_440 },
  rideau: { fermeMs: 1_400, tientMs: 400, ouvreMs: 1_600 },
  iris: { fermeMs: 1_500, tientMs: 100, ouvreMs: 1_000 },
  travelling: { fermeMs: 0, tientMs: 0, ouvreMs: 1_400 },
};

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
}

const RIEN: EtatDePassage = { phase: null, depuisPhaseMs: 0, basculee: false, basculeMs: null };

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
    const { phase, depuisPhaseMs } = phaseEntre(t, 0, finFerme, abandon, abandon + profil.ouvreMs);
    return { phase, depuisPhaseMs, basculee: t >= arriveeMs, basculeMs: arriveeMs };
  }

  const finTenue = arriveeMs === null ? abandon : Math.max(profil.fermeMs + profil.tientMs, arriveeMs);
  const { phase, depuisPhaseMs } = phaseEntre(t, 0, finFerme, finTenue, finTenue + profil.ouvreMs);
  if (t < 0) return RIEN;
  return {
    phase,
    depuisPhaseMs,
    basculee: arriveeMs !== null && t >= finTenue,
    basculeMs: arriveeMs !== null ? finTenue : null,
  };
}

/**
 * Combien de temps avant la fin de la grille le passage de sortie commence à
 * se fermer : sa fermeture, plus la moitié de son temps tenu.
 */
export function avanceDeSortie(profil: ProfilDePassage): number {
  return profil.fermeMs + profil.tientMs / 2;
}

/** La plus grande avance des quatre : ce que le repos après le salut doit laisser. */
export const AVANCE_DE_SORTIE_MAX_MS = Math.max(
  ...Object.values(PROFILS_DE_PASSAGE).map((profil) => avanceDeSortie(profil)),
);

/**
 * Le passage de la fin de la grille vers la question suivante.
 *
 * `t` se compte depuis la fin de la grille (`balayageElapsedMs -
 * dureeBalayageMs`) : zéro est l'instant où l'écran change, et le passage est
 * fermé à cet instant-là, au milieu de son temps tenu. Le travelling, qui ne
 * ferme rien, fond d'un écran dans l'autre à partir de zéro.
 */
export function passageDeSortie(profil: ProfilDePassage, t: number): EtatDePassage {
  const debut = -avanceDeSortie(profil);
  const finTenue = profil.tientMs / 2;
  const { phase, depuisPhaseMs } = phaseEntre(t, debut, debut + profil.fermeMs, finTenue, finTenue + profil.ouvreMs);
  return { phase, depuisPhaseMs, basculee: t >= 0, basculeMs: 0 };
}

/**
 * La révélation court-elle ?
 *
 * Elle part à la bascule du passage d'entrée — à la réouverture, pas à
 * l'arrivée de la charge — et dure `dureeMs`.
 */
export function revelationEnCours(passage: EtatDePassage, t: number, dureeMs: number): boolean {
  return passage.basculeMs !== null && t >= passage.basculeMs && t < passage.basculeMs + dureeMs;
}
