/**
 * Les trois scènes du Battle Royale entre deux questions, hors React : la
 * roulette de la bonne réponse, la poursuite du balayage, le salut des
 * survivantes.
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
   LA ROULETTE
   --------------------------------------------------------------------------- */

/** Le suspense : les tuiles s'allument tour à tour, de plus en plus lentement. */
export const ROULETTE_MS = 1_200;
/** Les instants où la lumière change de tuile — une roue qui freine. Le dernier tombe sur la bonne. */
export const PAS_DE_LA_ROULETTE_MS = [0, 70, 145, 230, 330, 450, 590, 750, 940, 1_200] as const;
/** Le titre passe de « Et la bonne réponse est… » à « La bonne réponse ». */
export const TITRE_DE_VERDICT_MS = 1_250;
/** Les fausses s'éteignent. */
export const EXTINCTION_MS = 1_300;
/** La bonne passe au vert : la vague monte, la coche se trace. */
export const VAGUE_MS = 1_350;
/** Les barres poussent, une par tuile, et leurs compteurs défilent. */
export const BARRES_MS = 2_100;
export const ECART_DES_BARRES_MS = 120;

/**
 * L'ordre des tuiles de la révélation.
 *
 * CELUI DE LA QUESTION, que les joueuses et joueurs ont encore en tête — tel
 * que CET écran l'a montré, mélange compris. L'ordre d'avant rangeait la bonne
 * réponse en premier : il la trahirait avant que la roulette ne s'arrête.
 *
 * Quand l'ordre affiché n'est pas connu — une partie rejointe en route, une
 * question à réponse libre —, l'ordre alphabétique : il ne dit rien de la
 * bonne réponse, et il est le même pour tout le monde.
 *
 * La bonne réponse et toute proposition choisie par quelqu'un y figurent
 * toujours, même absentes de l'ordre affiché.
 */
export function ordreDesTuiles(affiche: readonly string[] | null, solution: string, parChoix: Record<string, number>): string[] {
  const connues = affiche && affiche.length > 0 ? [...affiche] : [];
  const manquantes = [solution, ...Object.keys(parChoix)].filter((c) => !connues.includes(c));
  if (connues.length === 0) return [...new Set(manquantes)].sort((a, b) => a.localeCompare(b, "fr"));
  return [...connues, ...new Set(manquantes)];
}

/**
 * Le tour que fait la lumière sur une grille de deux colonnes : dans le sens
 * des aiguilles d'une montre, par le bord.
 *
 * La rangée du haut de gauche à droite, la colonne de droite en descendant,
 * puis la colonne de gauche en remontant. À quatre tuiles : 0, 1, 3, 2.
 */
export function cycleDeRoulette(n: number): number[] {
  if (n <= 0) return [];
  const droite: number[] = [];
  const gauche: number[] = [];
  for (let i = 1; i < n; i++) (i % 2 === 1 ? droite : gauche).push(i);
  return [0, ...droite, ...gauche.reverse()];
}

/**
 * Quelle tuile est allumée à chaque pas de la roulette.
 *
 * Le départ est calculé pour que le DERNIER pas tombe sur la bonne réponse :
 * la roue a l'air de chercher, mais elle sait où elle s'arrête.
 */
export function pasDeLaRoulette(n: number, indexSolution: number): { ms: number; tuile: number }[] {
  const cycle = cycleDeRoulette(n);
  if (cycle.length === 0) return [];
  const derniere = PAS_DE_LA_ROULETTE_MS.length - 1;
  const position = Math.max(0, cycle.indexOf(indexSolution));
  const depart = (((position - derniere) % cycle.length) + cycle.length) % cycle.length;
  return PAS_DE_LA_ROULETTE_MS.map((ms, k) => ({ ms, tuile: cycle[(depart + k) % cycle.length] }));
}

/**
 * L'ordre dans lequel les barres poussent : la bonne d'abord, puis les autres
 * de la plus choisie à la moins choisie.
 */
export function ordreDesBarres(tuiles: readonly string[], solution: string, parChoix: Record<string, number>): string[] {
  const autres = tuiles.filter((t) => t !== solution).sort((a, b) => (parChoix[b] ?? 0) - (parChoix[a] ?? 0));
  return tuiles.includes(solution) ? [solution, ...autres] : autres;
}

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
