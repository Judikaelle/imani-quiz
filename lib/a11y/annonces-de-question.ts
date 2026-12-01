import { type Dictionnaire, fr } from "@/lib/i18n/fr";
import type { PhaseQuestion } from "@/lib/duel/lecture";
import type { SortDeJoueur } from "@/lib/multi/resolution";
import type { MotDeLaFin } from "@/lib/multi/trappe";

/**
 * Ce que l'écran de question dit à voix haute, hors du chrono.
 *
 * RIEN N'ANNONÇAIT L'ARRIVÉE D'UNE QUESTION, ni celle des propositions. Le
 * chrono partait sans un mot : l'énoncé n'existait qu'en copie sr-only, hors
 * de toute région vivante, et « Lecture de la question… » puis « Les réponses
 * arrivent… » n'étaient que du texte. Qui joue à l'oreille découvrait la
 * question en allant la chercher — pendant que le temps courait. Relevé par
 * l'audit d'accessibilité du 14 novembre 2026, deux dimensions.
 *
 * Le chrono a sa propre région (lib/a11y/announce.ts) : celle-ci ne dit que
 * ce qui change de question en question, une fois par phase.
 */
export function annonceDeQuestion(
  {
    phase,
    numero,
    total,
    enonce,
    propositions,
  }: {
  phase: PhaseQuestion;
  /** À partir de 1. */
  numero: number;
  total?: number;
  enonce: string;
  /** Dans l'ordre de l'écran, ou null pour une réponse à écrire. */
  propositions: readonly string[] | null;
  },
  t: Dictionnaire = fr,
): string {
  // Le décompte a son propre son, et la question n'est pas encore là.
  if (phase === "decompte") return "";
  if (phase === "lecture") {
    return total ? t.annonces.questionSurTotal(numero, total, enonce.trim()) : t.annonces.question(numero, enonce.trim());
  }
  // La phase de réponse : ce qu'on peut faire, maintenant que le chrono part.
  if (!propositions?.length) return t.annonces.ecrisTaReponse;
  return t.annonces.propositions(propositions.join(", "));
}

/**
 * Le verdict de l'Entraînement, dit à voix haute.
 *
 * Il paraissait sans être annoncé, et le bouton de certitude qui avait le
 * focus disparaissait avec lui : on validait, et l'on n'entendait plus rien.
 * Le mode fait pour apprendre taisait précisément ce qu'on venait apprendre.
 */
export function annonceDuVerdict(
  {
    correct,
    horsDelai,
    gagne,
    bonneReponse,
  }: {
  correct: boolean;
  horsDelai: boolean;
  /** Les points de la question, saignée déduite : peut être négatif. */
  gagne: number;
  bonneReponse: string;
  },
  t: Dictionnaire = fr,
): string {
  const titre = correct ? t.quiz.verdict.juste : horsDelai ? t.quiz.verdict.tropTard : t.quiz.verdict.rate;
  const n = Math.abs(gagne);
  const points = gagne >= 0 ? t.annonces.gagne(n) : t.annonces.perdu(n);
  return correct ? `${titre}, ${points}.` : `${titre}, ${points}. ${t.annonces.laBonneReponse(bonneReponse)}`;
}

/**
 * Ce que la région vivante de la royale dit d'un tour qui vient de fermer.
 *
 * D'abord mon sort — perdre une vie ne se voyait qu'aux cœurs de la jauge,
 * `aria-hidden`. Puis ce que la trappe montre : la bonne réponse, le « Le
 * savais-tu ? » et l'astuce. Ces trois-là n'existaient qu'en sr-only dans la
 * scène, hors de toute région vivante, et disparaissaient avec elle : on ne
 * les entendait qu'en allant les chercher (audit d'accessibilité du
 * 20 novembre 2026). Le texte entier, et non l'information tronquée que la
 * bulle affiche quand elle ne tient pas en deux lignes.
 *
 * Qui regarde, déjà sortie du jeu, n'entend pas « Tu perds une vie » : il n'y
 * a plus de vie à perdre.
 */
export function annonceDuTourDeRoyale(
  {
    sort,
    enLice,
    mesVies,
    solution,
    mot,
  }: {
    sort: Pick<SortDeJoueur, "juste" | "elimineIci" | "spectateur"> | null;
    enLice: number;
    mesVies: number;
    solution: string;
    mot: MotDeLaFin | null;
  },
  t: Dictionnaire = fr,
): string {
  const a = t.royale.annonce;
  const phrase = (t: string) => (/[.!?…]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`);
  const morceaux: string[] = [];
  if (sort && !sort.spectateur) {
    morceaux.push(sort.elimineIci ? a.tuSors : sort.juste ? a.bonne(enLice) : a.perdu(mesVies));
  }
  morceaux.push(phrase(a.laBonneReponse(solution)));
  if (mot?.info) morceaux.push(a.leSavaisTu(phrase(mot.info)));
  if (mot?.astuce) morceaux.push(a.pourSEnSouvenir(phrase(mot.astuce)));
  return morceaux.join(" ");
}
