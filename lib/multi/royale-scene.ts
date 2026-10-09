/**
 * Les scènes du Battle Royale entre deux questions, hors React : la poursuite
 * du balayage, le salut des survivantes. La bonne réponse, elle, se dit par la
 * trappe (lib/multi/trappe.ts), qui a remplacé la roulette en octobre 2026.
 *
 * Toutes jouées sur des horloges qu'on sait déjà lire — le départ de la
 * révélation, l'avancement du balayage servi par le serveur —, jamais sur un
 * compteur d'intervalles : un onglet qui revient d'un gel claque sur la bonne
 * image au lieu de tout rejouer en accéléré. Ce qui décide vit ici et se
 * teste ; les composants ne font que peindre.
 *
 * Les durées viennent des maquettes du 29 septembre 2026.
 */

/* ---------------------------------------------------------------------------
   LA POURSUITE
   --------------------------------------------------------------------------- */

/**
 * Le temps que le projecteur met à arriver sur une figure.
 *
 * 170 ms au pas plein de 420 ; au-delà de dix-neuf figures, le pas se
 * comprime et le trajet avec lui, dans la même proportion — sans quoi la
 * lumière arriverait après que la figure a déjà dû se résoudre.
 */
export function arriveeDuProjecteur(cadenceMs: number): number {
  return Math.max(0, Math.min(170, Math.round((cadenceMs * 170) / 420)));
}

/** Le gel sur une sortie : 250 ms, et jamais plus que ce que le pas laisse après l'arrivée. */
export function gelDeSortie(cadenceMs: number): number {
  return Math.max(0, Math.min(250, cadenceMs - arriveeDuProjecteur(cadenceMs)));
}

/** La chute au ralenti d'une figure qui sort, gel non compris. */
export const CHUTE_LENTE_MS = 2_300;

/** Combien de temps le bandeau « Toi : … » reste, et la grille rapprochée. */
export const TON_MOMENT_MS = 1_200;

export interface EtatDeLaPoursuite {
  /** La salle est-elle éteinte ? */
  nuit: boolean;
  /** Le rang (dans `ordre`) de la figure sous le projecteur, ou null. */
  eclairee: number | null;
  /** Combien de figures, dans l'ordre, se sont déjà résolues. */
  resolues: number;
}

/**
 * Où en est la poursuite, `balayageElapsedMs` après le départ du balayage.
 *
 * Une figure est ÉCLAIRÉE pendant tout son pas, et se RÉSOUT quand la lumière
 * l'a atteinte — `arriveeDuProjecteur` après le début de son pas. Avant zéro,
 * la grille attend, allumée ; après le dernier pas, la lumière s'en va et la
 * salle se rallume.
 */
export function poursuite(balayageElapsedMs: number, aBalayer: number, cadenceMs: number): EtatDeLaPoursuite {
  const n = Math.max(0, Math.trunc(aBalayer));
  if (n === 0 || balayageElapsedMs < 0) return { nuit: false, eclairee: null, resolues: 0 };
  const fin = n * cadenceMs;
  const arrivee = arriveeDuProjecteur(cadenceMs);
  const resolues = Math.min(n, Math.max(0, Math.floor((balayageElapsedMs - arrivee) / cadenceMs) + 1));
  if (balayageElapsedMs >= fin) return { nuit: false, eclairee: null, resolues: n };
  return { nuit: true, eclairee: Math.floor(balayageElapsedMs / cadenceMs), resolues };
}

/** L'instant, sur l'horloge du balayage, où la figure de ce rang se résout. */
export function instantDeResolution(rang: number, cadenceMs: number): number {
  return rang * cadenceMs + arriveeDuProjecteur(cadenceMs);
}

/* ---------------------------------------------------------------------------
   LE SALUT
   --------------------------------------------------------------------------- */

/** Le premier saut, compté depuis la fin du balayage. */
export const SAUT_DEPART_MS = 150;
/** Ce que dure un saut. */
export const SAUT_MS = 620;
/** « N en lice » s'affiche au centre. */
export const ANNONCE_MS = 700;
/** …puis file se ranger dans l'en-tête. */
export const ANNONCE_DEPART_MS = 2_000;
/** Les figures grandissent en prenant la place laissée vide. */
export const PROMOTION_MS = 2_250;
/** Le salut entier : la promotion finie. */
export const SALUT_MS = 3_000;

/**
 * L'écart entre deux sauts : 60 ms, et moins quand elles sont nombreuses —
 * la cascade ne dépasse jamais six cents millisecondes, sans quoi la
 * cinquantième sauterait après que l'annonce a commencé.
 */
export function ecartDuSaut(survivantes: number): number {
  return Math.min(60, Math.floor(600 / Math.max(1, survivantes)));
}

export interface EtatDuSalut {
  /** Les survivantes sautent-elles encore ? */
  cascade: boolean;
  /** L'annonce « N en lice » est-elle à l'écran ? */
  annonce: "absente" | "au-centre" | "au-rangement";
  /** Les figures ont-elles pris leur nouvelle taille ? */
  promue: boolean;
}

/**
 * Où en est le salut, `depuisFinMs` après le dernier pas du balayage.
 *
 * Négatif : le balayage court encore, rien du salut n'a commencé.
 */
export function salut(depuisFinMs: number, survivantes: number): EtatDuSalut {
  if (depuisFinMs < 0) return { cascade: false, annonce: "absente", promue: false };
  const finCascade = SAUT_DEPART_MS + Math.max(0, survivantes - 1) * ecartDuSaut(survivantes) + SAUT_MS;
  const annonce =
    depuisFinMs < ANNONCE_MS
      ? "absente"
      : depuisFinMs < ANNONCE_DEPART_MS
        ? "au-centre"
        : depuisFinMs < ANNONCE_DEPART_MS + 480
          ? "au-rangement"
          : "absente";
  return { cascade: depuisFinMs < finCascade, annonce, promue: depuisFinMs >= PROMOTION_MS };
}
