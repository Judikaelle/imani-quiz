/**
 * Le temps de lecture : la question s'installe avant que le chrono parte.
 *
 * Jusqu'ici la question et ses propositions arrivaient ensemble, chrono déjà
 * lancé. Lire l'énoncé coûtait donc du temps de réponse, et le plus rapide
 * était souvent celui qui lisait en diagonale — pas celui qui savait. Le
 * départ est maintenant daté quelques secondes dans le futur : l'énoncé
 * s'écrit pendant ce temps mort, les propositions n'apparaissent qu'à zéro, et
 * c'est là seulement que le chrono commence à courir.
 *
 * Le temps écoulé négatif portait déjà le décompte de la première question
 * (voir DUEL_COUNTDOWN_SECONDS) : on rallonge simplement cette avance, et les
 * deux écrans restent d'accord sans qu'on ait à leur parler.
 */

/** Combien de temps l'énoncé reste seul à l'écran, avant les propositions. */
export const DUEL_LECTURE_SECONDS = 3;
export const DUEL_LECTURE_MS = DUEL_LECTURE_SECONDS * 1000;

/** Petit retard avant la première lettre, pour que la carte soit posée quand ça s'écrit. */
const FRAPPE_DEBUT_MS = 200;
/** L'énoncé finit de s'écrire un peu avant les propositions : on le lit posément. */
const FRAPPE_FENETRE_MS = DUEL_LECTURE_MS - 900;
/** Au-delà, une question courte s'écrirait au ralenti. */
const FRAPPE_MAX_MS_PAR_CARACTERE = 110;

export type PhaseQuestion = "decompte" | "lecture" | "reponse";

/**
 * Où en est la question, d'après le seul temps écoulé depuis le départ.
 *
 * `premiere` réserve le « 3, 2, 1 » à la première question. Les suivantes
 * n'ont que la lecture : leur départ est arrondi à la seconde supérieure, si
 * bien que leur avance dépasse légèrement le temps de lecture — sans cette
 * garde, un décompte d'une seconde clignoterait à chaque passage.
 */
export function phaseDeQuestion(elapsedMs: number, premiere: boolean): PhaseQuestion {
  if (elapsedMs >= 0) return "reponse";
  if (premiere && elapsedMs < -DUEL_LECTURE_MS) return "decompte";
  return "lecture";
}

/** Le chiffre du décompte, ou 0 quand on n'y est plus. */
export function chiffreDuDecompte(elapsedMs: number, premiere: boolean): number {
  if (phaseDeQuestion(elapsedMs, premiere) !== "decompte") return 0;
  return Math.ceil((-elapsedMs - DUEL_LECTURE_MS) / 1000);
}

/**
 * Combien de caractères de `texte` sont écrits après `depuisMs`.
 *
 * Partagée entre le projecteur et la partie pour que l'énoncé s'écrive de la
 * même façon des deux côtés — c'était la demande : pendant une partie, la
 * question doit se révéler comme au reveal.
 */
export function caracteresTapes(
  texte: string,
  depuisMs: number,
  fenetreMs = FRAPPE_FENETRE_MS,
  debutMs = FRAPPE_DEBUT_MS,
): number {
  return avanceeDeFrappe(texte, depuisMs, fenetreMs, debutMs).ecrits;
}

/**
 * La frappe au caractère près — et à la fraction de caractère près.
 *
 * `ecrits` est le nombre de caractères entièrement posés ; `fraction` dit où
 * en est celui qui s'écrit, entre 0 et 1. C'est cette fraction qui fait la
 * différence entre une lettre qui apparaît d'un coup et une lettre qui vient :
 * en dessous d'un certain rythme, l'apparition sèche donne une saccade, alors
 * qu'un fondu de quelques dizaines de millisecondes se lit comme une frappe.
 */
export function avanceeDeFrappe(
  texte: string,
  depuisMs: number,
  fenetreMs = FRAPPE_FENETRE_MS,
  debutMs = FRAPPE_DEBUT_MS,
): { ecrits: number; fraction: number } {
  const parCaractere = Math.min(FRAPPE_MAX_MS_PAR_CARACTERE, fenetreMs / Math.max(1, texte.length));
  const brut = (depuisMs - debutMs) / parCaractere;
  const ecrits = Math.max(0, Math.min(texte.length, Math.floor(brut)));
  const fraction = ecrits >= texte.length ? 1 : Math.max(0, Math.min(1, brut - ecrits));
  return { ecrits, fraction };
}

/** Le temps écoulé, ramené dans la lecture : 0 au tout début de l'énoncé. */
export function depuisDebutDeLecture(elapsedMs: number): number {
  return elapsedMs + DUEL_LECTURE_MS;
}
