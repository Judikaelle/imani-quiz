import { DUEL_COUNTDOWN_SECONDS, PHRASE_DU_DEPART_SECONDS } from "@/lib/duel/chrono";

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

/**
 * À quelle vitesse l'énoncé s'écrit.
 *
 * Vingt caractères par seconde, soit environ deux cent quarante mots par
 * minute : on lit en même temps que ça s'écrit, sans courir derrière. La
 * frappe n'est donc pas un effet posé sur une durée fixe — c'est elle qui
 * DONNE la durée, et une question deux fois plus longue reste deux fois plus
 * longtemps à l'écran.
 *
 * Le chrono de la réponse, lui, ne s'allonge plus : c'est le temps réglé
 * (questionTimerSeconds, lib/duel/scoring.ts). Il s'allongeait de quinze
 * caractères par seconde, et le fait encore pour les parties d'avant le
 * 30 septembre 2026, relues avec le chrono qu'elles ont eu.
 */
export const LECTURE_CARACTERES_PAR_SECONDE = 20;
const MS_PAR_CARACTERE = 1000 / LECTURE_CARACTERES_PAR_SECONDE;

/**
 * Le temps d'arrêt entre la dernière lettre et l'arrivée des propositions.
 *
 * L'énoncé fini, on ne bascule pas aussitôt : deux secondes pour le relire en
 * entier — c'est le moment où l'on comprend la question, la frappe n'étant que
 * le moment où on la découvre.
 */
export const LECTURE_PAUSE_MS = 2_000;

/** Au-delà, une question fleuve retiendrait l'écran trop longtemps. */
export const FRAPPE_MAX_MS = 6_000;

/** Petit retard avant la première lettre, pour que la carte soit posée quand ça s'écrit. */
const FRAPPE_DEBUT_MS = 200;
/** Au-delà, une question courte s'écrirait au ralenti. */
const FRAPPE_MAX_MS_PAR_CARACTERE = 110;

/**
 * Combien de temps l'énoncé de CE texte met à s'écrire.
 *
 * `facteur` ralentit la lecture : 1,5 pour une lecture posée, 2 pour une
 * lecture lente — le rythme d'une séance d'entraînement (lib/solo/rythme.ts).
 * Partout ailleurs, il vaut 1.
 */
export function frappeDe(texte: string, facteur = 1): number {
  return Math.min(FRAPPE_MAX_MS, Math.ceil(texte.length * MS_PAR_CARACTERE)) * facteur;
}

/**
 * Combien de temps l'énoncé reste seul à l'écran, avant les propositions.
 *
 * C'était trois secondes pour toute question, quelle que soit sa longueur :
 * une question d'une ligne attendait pour rien, une de six lignes n'était pas
 * lue quand le chrono partait — et c'est alors la vitesse de lecture qu'on
 * mesurait, pas le savoir.
 */
export function lectureDe(texte: string, facteur = 1): number {
  return FRAPPE_DEBUT_MS + frappeDe(texte, facteur) + LECTURE_PAUSE_MS * facteur;
}

/**
 * Le repli, pour qui n'a pas encore l'énoncé sous la main : la page de jeu
 * avant sa première lecture, les panneaux de mise au point.
 */
export const DUEL_LECTURE_MS = lectureDe("x".repeat(60));

/**
 * Le plus long temps de lecture qu'un énoncé puisse jamais imposer.
 *
 * `frappeDe` plafonne à `FRAPPE_MAX_MS` passé cent vingt caractères à ce
 * rythme (six mille millisecondes à vingt caractères par seconde) : mille
 * suffisent largement à saturer ce plafond, quel que soit le texte réel.
 * Sert de borne côté serveur (lib/multi/resolution.ts), là où aucun énoncé
 * concret n'est encore en main pour appeler `lectureDe` directement.
 */
export const LECTURE_MAX_MS = lectureDe("x".repeat(1_000));

export type PhaseQuestion = "decompte" | "lecture" | "reponse";

/**
 * Où en est la question, d'après le seul temps écoulé depuis le départ.
 *
 * `premiere` réserve le « 3, 2, 1 » à la première question. Les suivantes
 * n'ont que la lecture : leur départ est arrondi à la seconde supérieure, si
 * bien que leur avance dépasse légèrement le temps de lecture — sans cette
 * garde, un décompte d'une seconde clignoterait à chaque passage.
 */
export function phaseDeQuestion(elapsedMs: number, premiere: boolean, lectureMs: number): PhaseQuestion {
  if (elapsedMs >= 0) return "reponse";
  if (premiere && elapsedMs < -lectureMs) return "decompte";
  return "lecture";
}

/**
 * Ce que le départ d'une partie montre, à cet instant, avant la lecture de la
 * première question. Rien hors de la première question, ni une fois la
 * lecture commencée.
 *
 * Une partie à plusieurs (`aPlusieurs`) a son départ daté par
 * `AVANCE_DU_DEPART_MS` (lib/duel/chrono.ts) : « Préparez-vous… ça va
 * partir ! », 3, 2, 1, puis la phrase de la confiance. Les autres — Royale,
 * Entraînement — gardent leurs seuls chiffres.
 */
export type MomentDuDepart = { type: "annonce" } | { type: "chiffre"; chiffre: number } | { type: "phrase" } | null;

export function momentDuDepart(elapsedMs: number, premiere: boolean, lectureMs: number, aPlusieurs = false): MomentDuDepart {
  if (!premiere) return null;
  const avantLaLecture = -elapsedMs - lectureMs;
  if (avantLaLecture <= 0) return null;
  if (!aPlusieurs) return { type: "chiffre", chiffre: Math.ceil(avantLaLecture / 1000) };
  const avantLaPhrase = avantLaLecture - PHRASE_DU_DEPART_SECONDS * 1000;
  if (avantLaPhrase <= 0) return { type: "phrase" };
  const chiffre = Math.ceil(avantLaPhrase / 1000);
  return chiffre > DUEL_COUNTDOWN_SECONDS ? { type: "annonce" } : { type: "chiffre", chiffre };
}

/** Le chiffre du décompte, ou 0 quand on n'y est plus. */
export function chiffreDuDecompte(elapsedMs: number, premiere: boolean, lectureMs: number): number {
  if (phaseDeQuestion(elapsedMs, premiere, lectureMs) !== "decompte") return 0;
  return Math.ceil((-elapsedMs - lectureMs) / 1000);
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
  fenetreMs?: number,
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
  fenetreMs?: number,
  debutMs = FRAPPE_DEBUT_MS,
): { ecrits: number; fraction: number } {
  // Sans fenêtre donnée, c'est celle du texte : la frappe dure ce qu'il faut
  // pour le lire. Le projecteur, lui, passe la sienne — elle vient du profil.
  const fenetre = fenetreMs ?? frappeDe(texte);
  const parCaractere = Math.min(FRAPPE_MAX_MS_PAR_CARACTERE, fenetre / Math.max(1, texte.length));
  const brut = (depuisMs - debutMs) / parCaractere;
  const ecrits = Math.max(0, Math.min(texte.length, Math.floor(brut)));
  const fraction = ecrits >= texte.length ? 1 : Math.max(0, Math.min(1, brut - ecrits));
  return { ecrits, fraction };
}

/** Le temps écoulé, ramené dans la lecture : 0 au tout début de l'énoncé. */
export function depuisDebutDeLecture(elapsedMs: number, lectureMs: number): number {
  return elapsedMs + lectureMs;
}
