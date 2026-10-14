/**
 * Les passages d'écran du Battle Royale, hors React.
 *
 * Deux instants changent d'écran à chaque question :
 *
 * 1. **L'entrée** — la fin du chrono, vers la bonne réponse. Son instant
 *    n'est pas connu au milliseconde : l'écran change à l'arrivée de la charge
 *    de charnière. UN VOLET JAUNE VERTICAL LA COUVRAIT, retiré le 14 octobre
 *    2026 à la demande de Pierre : la question reste figée à l'écran jusqu'à
 *    la charge, et la trappe part à son arrivée. Le volet garde son profil,
 *    réduit à zéro (`VOLET_D_ENTREE`), et l'écran ne le peint plus : la
 *    mécanique qui attend la charge — bascule, tenue, abandon — est la même.
 * 2. **La sortie** — la fin de la trappe, vers la question suivante : le
 *    volet HORIZONTAL. Son instant est CONNU (la même horloge date la question
 *    suivante) : le volet se joue entier AVANT lui, et finit de se rouvrir à
 *    l'instant exact où la lecture de la question commence.
 *
 * DANS LES DEUX SENS, L'ÉCRAN QUI ARRIVE NE DÉMARRE QU'UNE FOIS DÉCOUVERT. Il
 * est posé sous le volet à la bascule, immobile, et ne part — la trappe,
 * l'énoncé qui s'écrit — qu'à la fin de la réouverture (`ouvertMs`).
 *
 * DEUX VOLETS JAUNES, SANS MOT, ET PLUS DE CHOIX (10 octobre 2026, demande de
 * Pierre). Les Options proposaient un voile, un rideau, un travelling — et un
 * iris, retiré le matin même — habillés du mot « Royale ». Il reste le volet
 * vertical vers la réponse et l'horizontal vers la question suivante : on
 * sait, au sens du volet, où l'on va. Il ne reste que l'horizontal depuis le
 * 14 octobre 2026 : le vertical est retiré, voir plus haut.
 *
 * PLUS COURTS AUSSI : une seconde chacun, contre 1,6 s. Et le volet d'entrée
 * ne part plus au chrono pour tenir fermé jusqu'à la charge — jusqu'à 2,7 s
 * chez qui la demande en dernier — : chaque écran sait quand il la demandera
 * (`gigueDeCharniere`), et le volet part juste à temps pour être fermé à
 * cet instant-là (`departDuVoletDEntree`). Il ne tient plus fermé que le
 * temps du réseau ; la question, figée, reste à l'écran jusque-là.
 *
 * Tout ce qui décide vit ici et se teste ; le composant ne fait que peindre
 * la phase qu'on lui donne.
 */

export interface ProfilDePassage {
  /** Le temps qu'il met à se fermer. */
  fermeMs: number;
  /** Le temps qu'il tient fermé, au moins. */
  tientMs: number;
  /** Le temps qu'il met à se rouvrir. */
  ouvreMs: number;
}

/**
 * L'entrée, vers la bonne réponse : plus de volet (14 octobre 2026). Il
 * montait du bas, tenait, repartait par le haut — une seconde jaune entre la
 * question et la trappe, que Pierre a demandé de retirer. À zéro, le passage
 * bascule à l'arrivée de la charge, et la révélation part à cet instant.
 */
export const VOLET_D_ENTREE: ProfilDePassage = { fermeMs: 0, tientMs: 0, ouvreMs: 0 };

/** Le volet horizontal, vers la question suivante : il entre par la gauche, tient, sort par la droite. */
export const VOLET_DE_SORTIE: ProfilDePassage = { fermeMs: 380, tientMs: 200, ouvreMs: 420 };

/** La durée entière d'un passage : fermé, tenu, rouvert. */
export function dureeDuPassage(profil: ProfilDePassage): number {
  return profil.fermeMs + profil.tientMs + profil.ouvreMs;
}

/**
 * Combien de temps un passage d'entrée attend une charge qui n'arrive pas.
 *
 * Un volet fermé qui attend un réseau tombé cacherait l'écran pour de bon :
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
 * Quand le volet d'entrée doit partir pour être fermé — et avoir tenu son
 * temps — à l'instant où ce joueur demandera la charge : `attenteMs` après la
 * fin du chrono (la marge de charnière plus sa gigue). Zéro pour qui la
 * demande tout de suite, le meneur.
 */
export function departDuVoletDEntree(profil: ProfilDePassage, attenteMs: number): number {
  return Math.max(0, Math.round(attenteMs) - profil.fermeMs - profil.tientMs);
}

/**
 * Le passage de la fin du chrono vers la bonne réponse.
 *
 * `t` se compte depuis la fin du chrono, sur l'horloge de ce joueur.
 * `arriveeMs` est le `t` auquel la charge est arrivée, null avant. `departMs`
 * est l'instant où le volet part (`departDuVoletDEntree`) ; une charge
 * arrivée plus tôt que prévu le fait partir aussitôt.
 *
 * LA BASCULE ATTEND LES DEUX : la fermeture complète (plus son temps tenu) ET
 * la charge. Tant que la charge manque, le passage tient fermé ; passé
 * `TENUE_MAX_MS`, il se rouvre sur la question figée plutôt que de cacher
 * l'écran pour de bon — et une charge encore plus tardive bascule alors sans
 * passage, là où elle tombe.
 */
export function passageDEntree(profil: ProfilDePassage, t: number, arriveeMs: number | null, departMs = 0): EtatDePassage {
  const depart = Math.max(0, arriveeMs !== null ? Math.min(departMs, arriveeMs) : departMs);
  const e = passageDepuisSonDepart(profil, t - depart, arriveeMs === null ? null : arriveeMs - depart);
  if (depart === 0) return e;
  return {
    ...e,
    basculeMs: e.basculeMs === null ? null : e.basculeMs + depart,
    ouvertMs: e.ouvertMs === null ? null : e.ouvertMs + depart,
  };
}

/** Le passage d'entrée, `t` et l'arrivée comptés depuis le départ du volet. */
function passageDepuisSonDepart(profil: ProfilDePassage, t: number, arriveeMs: number | null): EtatDePassage {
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

/** L'avance du volet de sortie : ce que le temps de sortie doit laisser. */
export const AVANCE_DE_SORTIE_MAX_MS = avanceDeSortie(VOLET_DE_SORTIE);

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
 * il remontait encore.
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
