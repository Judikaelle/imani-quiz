import { fr } from "@/lib/i18n/fr";
import { type Langue, separateurDecimal } from "@/lib/i18n/langues";
import { playerName } from "@/lib/duel/display";
import type { Histoire, QuestionAuProjecteur, Vedette } from "@/lib/multi/reveal";

/**
 * La bataille au temps : dès deux bonnes réponses, le projecteur court le
 * point de vitesse.
 *
 * Pierre, le 31 octobre 2026 : « 2 joueurs ont la bonne réponse, on révèle
 * les mauvaises réponses puis bataille au temps ». Le point de vitesse ne se
 * lisait qu'à un ⚡ près d'un score, dès le verdict ; le photo-finish, une
 * scène à part avant le classement, ne courait que sous une seconde d'écart.
 *
 * Désormais la course au classement s'arrête avant la vague du chrono : un
 * couloir par bonne réponse, une horloge qui affiche le vrai temps de réponse,
 * et chacun franchit sa ligne quand elle affiche le sien. Moins de 0,6 s entre
 * les deux premiers : photo-finish, au ralenti. Le premier, s'il est seul à
 * son temps, prend l'Éclair — et la vague du chrono le paie aussitôt après.
 *
 * L'horloge ne court pas à vitesse constante : trente secondes de réponse ne
 * tiennent pas à l'écran. Elle va du départ au deuxième temps — celui qui
 * décide — en une seconde et demie, puis expédie les suivants. Mais elle dit
 * toujours le vrai temps : on peut la lire.
 *
 * RIEN NE S'Y DEVINE AVANT LA LIGNE. Les couloirs sont rangés dans l'ordre du
 * classement d'avant la question, pas dans celui des arrivées, et la bataille
 * a lieu dès deux bonnes réponses, serrée ou non.
 *
 * Comme tout le projecteur, c'est une fonction du temps écoulé.
 */

/** Le temps de voir les couloirs avant que l'horloge ne parte. */
export const AVANT_LE_DEPART_MS = 500;
/** Ce que met l'horloge pour atteindre le deuxième temps, sans ralenti. */
export const JUSQU_A_LA_DECISION_MS = 1_500;
/** Sous cet écart entre les deux premiers : photo-finish. */
export const ECART_DU_PHOTO_FINISH_MS = 600;
/** Ce que dure le ralenti à l'écran, au moins. */
export const DUREE_DU_PHOTO_FINISH_MS = 1_500;
/** Le ralenti commence un peu avant le premier, et finit un peu après le deuxième. */
const RALENTI_AVANT_MS = 350;
const RALENTI_APRES_MS = 100;
/** Une fois la bataille jouée, les suivants arrivent en moins de temps que ça. */
export const APRES_LA_DECISION_MS = 900;
/** Le temps de lire le résultat, l'Éclair collé. */
export const TENUE_DE_LA_BATAILLE_MS = 1_000;
/** Le résultat se dit juste après que le deuxième a passé sa ligne. */
export const APRES_LA_LIGNE_MS = 200;

export interface Bataille {
  /** Les bonnes réponses, dans l'ordre du classement d'avant la question. */
  couloirs: string[];
  /** Le temps de réponse de chacun, en millisecondes. */
  temps: Record<string, number>;
  /** Qui prend le point de vitesse — le barème l'a déjà dit (`vainqueurDeVitesse`). */
  eclair: string | null;
  /** Les deux premiers au même temps : personne n'a l'Éclair. */
  exAequo: boolean;
  /** Quand chacun franchit sa ligne, en millisecondes depuis le début de la bataille. */
  arrivees: Record<string, number>;
  /** Quand le deuxième franchit la sienne : la bataille est jouée. */
  decision: number;
  ralenti: { de: number; a: number } | null;
  duree: number;
  /** [écran, horloge], en millisecondes : l'horloge se lit entre ces points. */
  noeuds: [number, number][];
}

/** L'instant à l'écran où l'horloge affiche `ms`. */
function ecranDe(noeuds: [number, number][], ms: number): number {
  for (let k = 1; k < noeuds.length; k++) {
    const [s0, c0] = noeuds[k - 1];
    const [s1, c1] = noeuds[k];
    if (c1 > c0 && ms <= c1) return s0 + ((Math.max(ms, c0) - c0) / (c1 - c0)) * (s1 - s0);
  }
  return noeuds[noeuds.length - 1][0];
}

/**
 * La bataille d'une question, ou rien : il faut deux bonnes réponses pour
 * se disputer le point de vitesse.
 *
 * `ordre` : le classement d'avant la question (`ordreAvantDe`).
 * `vitesse` : qui a eu le point, d'après le barème.
 */
export function batailleDe({
  reponses,
  ordre,
  vitesse,
}: {
  reponses: QuestionAuProjecteur["reponses"];
  ordre: string[];
  vitesse: string | null;
}): Bataille | null {
  const couloirs = ordre.filter((u) => reponses[u]?.correct);
  if (couloirs.length < 2) return null;
  const temps: Record<string, number> = {};
  for (const u of couloirs) temps[u] = Math.max(0, reponses[u]!.ms);
  const tries = couloirs.map((u) => temps[u]).sort((a, b) => a - b);
  const [t1, t2] = tries;
  const dernier = tries[tries.length - 1];

  // L'horloge, en millisecondes de réponse par milliseconde d'écran : jamais
  // plus lente que le vrai temps, hors du ralenti.
  const allure = Math.max(1, t2 / JUSQU_A_LA_DECISION_MS);
  const noeuds: [number, number][] = [[0, 0]];
  let ecran = AVANT_LE_DEPART_MS;
  let horloge = 0;
  noeuds.push([ecran, 0]);
  const jusqua = (cible: number, duree: number) => {
    ecran += duree;
    horloge = cible;
    noeuds.push([ecran, horloge]);
  };
  let ralenti: Bataille["ralenti"] = null;
  if (t2 - t1 < ECART_DU_PHOTO_FINISH_MS) {
    const de = Math.max(0, t1 - RALENTI_AVANT_MS);
    const a = Math.min(dernier, t2 + RALENTI_APRES_MS);
    if (de > 0) jusqua(de, de / allure);
    const debut = ecran;
    jusqua(a, Math.max((a - de) / allure, DUREE_DU_PHOTO_FINISH_MS));
    ralenti = { de: debut, a: ecran };
  } else {
    jusqua(t2, t2 / allure);
  }
  if (dernier > horloge) {
    const reste = dernier - horloge;
    jusqua(dernier, reste / Math.max(allure, reste / APRES_LA_DECISION_MS));
  }

  const arrivees: Record<string, number> = {};
  for (const u of couloirs) arrivees[u] = ecranDe(noeuds, temps[u]);
  return {
    couloirs,
    temps,
    eclair: vitesse && couloirs.includes(vitesse) ? vitesse : null,
    exAequo: t1 === t2,
    arrivees,
    decision: ecranDe(noeuds, t2),
    ralenti,
    duree: ecran + TENUE_DE_LA_BATAILLE_MS,
    noeuds,
  };
}

/**
 * La même bataille, courue `f` fois plus lentement à l'écran : l'horloge dit
 * toujours le vrai temps, les arrivées et le ralenti s'étirent avec elle. La
 * tenue finale ne s'étire pas : c'est le temps de lire, pas de courir.
 *
 * Pour l'Arène (Tony, 17 novembre 2026 : « ça va beaucoup trop vite ») : tout
 * ce qui suit la bataille — la course au classement, la frise, ses sons —
 * lit `duree` et `arrivees`, donc s'allonge d'autant sans rien d'autre.
 */
export function etireeDe(b: Bataille, f: number): Bataille {
  if (f === 1) return b;
  return {
    ...b,
    arrivees: Object.fromEntries(Object.entries(b.arrivees).map(([u, t]) => [u, t * f])),
    decision: b.decision * f,
    ralenti: b.ralenti && { de: b.ralenti.de * f, a: b.ralenti.a * f },
    duree: (b.duree - TENUE_DE_LA_BATAILLE_MS) * f + TENUE_DE_LA_BATAILLE_MS,
    noeuds: b.noeuds.map(([ecran, horloge]) => [ecran * f, horloge]),
  };
}

/** Au centième : un photo-finish se joue sous le dixième. */
/** Les secondes au centième, avec la virgule du français ou le point de l'anglais. */
export const auCentieme = (ms: number, langue: Langue = "fr") => `${(ms / 1000).toFixed(2).replace(".", separateurDecimal(langue))} s`;

/** Ce qu'affiche l'horloge, `t` millisecondes après le début de la bataille. */
export function horlogeDe(b: Bataille, t: number): number {
  const n = b.noeuds;
  if (t <= 0) return 0;
  for (let k = 1; k < n.length; k++) {
    const [s0, c0] = n[k - 1];
    const [s1, c1] = n[k];
    if (t <= s1) return s1 === s0 ? c1 : c0 + ((t - s0) / (s1 - s0)) * (c1 - c0);
  }
  return n[n.length - 1][1];
}

/** Où en est la figure de `u` sur son couloir : de 0 au départ à 1 sur la ligne. */
export function avanceeDe(b: Bataille, u: string, t: number): number {
  const temps = b.temps[u];
  if (temps === undefined) return 0;
  return temps === 0 ? (t >= b.arrivees[u] ? 1 : 0) : Math.min(1, horlogeDe(b, t) / temps);
}

/**
 * Quand le temps de réponse de `u` peut se lire sur son panneau ou sa colonne.
 *
 * Il s'y lisait dès le début : à deux bonnes réponses, la bataille était
 * jouée avant d'être courue. Jamais avant le verdict — ne le cacher qu'aux
 * questions qui auront leur bataille dirait qu'il y aura deux bonnes
 * réponses —, et pour qui la court, une fois qu'elle est jouée.
 *
 * `bataille.debut` : quand elle commence, en millisecondes depuis le départ
 * de la question.
 */
export function quandLeTempsSeLit(u: string, verdict: number, bataille: { b: Bataille; debut: number } | null): number {
  if (!bataille || !bataille.b.couloirs.includes(u)) return verdict;
  return Math.max(verdict, bataille.debut + bataille.b.decision + APRES_LA_LIGNE_MS);
}

/**
 * L'Éclair se colle dans la bataille, sur le couloir de qui l'a pris, quand
 * il passe la ligne — plus avec les vedettes, qui le montraient dès le
 * verdict, avant que le temps ne soit couru. L'album le compte toujours : il
 * lit `histoireDe`, qui ne change pas.
 */
export function eclairHorsDesVedettes(h: Histoire, vitesse: string | null): { histoire: Histoire; eclair: Vedette | null } {
  const k = h.vedettes.findIndex((v) => v.username === vitesse && v.sticker.titre === "Éclair");
  if (k < 0) return { histoire: h, eclair: null };
  return { histoire: { ...h, vedettes: h.vedettes.filter((_, i) => i !== k) }, eclair: h.vedettes[k] };
}

/** Ce que la bataille a donné, en toutes lettres, vu par `moi`. */
export function verdictDe(b: Bataille, moi: string, m: (typeof fr)["multi"]["bataille"]["verdict"] = fr.multi.bataille.verdict, langue: Langue = "fr"): string {
  const [premier, second] = [...b.couloirs].sort((x, y) => b.temps[x] - b.temps[y]);
  const avance = auCentieme(b.temps[second] - b.temps[premier], langue);
  if (!b.eclair) return m.exAequo;
  if (b.eclair === moi) return m.moi(avance);
  if (b.couloirs.includes(moi)) return m.plusVite(playerName(b.eclair), auCentieme(b.temps[b.eclair], langue), auCentieme(b.temps[moi], langue));
  return m.eclairPour(playerName(b.eclair), avance, playerName(second));
}
