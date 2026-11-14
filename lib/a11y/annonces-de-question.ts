import type { PhaseQuestion } from "@/lib/duel/lecture";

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
export function annonceDeQuestion({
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
}): string {
  // Le décompte a son propre son, et la question n'est pas encore là.
  if (phase === "decompte") return "";
  if (phase === "lecture") return `Question ${numero}${total ? ` sur ${total}` : ""}. ${enonce.trim()}`;
  // La phase de réponse : ce qu'on peut faire, maintenant que le chrono part.
  if (!propositions?.length) return "Le chrono part : écris ta réponse.";
  return `Le chrono part. Propositions : ${propositions.join(", ")}.`;
}

/**
 * Le verdict de l'Entraînement, dit à voix haute.
 *
 * Il paraissait sans être annoncé, et le bouton de certitude qui avait le
 * focus disparaissait avec lui : on validait, et l'on n'entendait plus rien.
 * Le mode fait pour apprendre taisait précisément ce qu'on venait apprendre.
 */
export function annonceDuVerdict({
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
}): string {
  const titre = correct ? "Juste" : horsDelai ? "Trop tard" : "Raté";
  const n = Math.abs(gagne);
  const points = `${gagne >= 0 ? "plus" : "moins"} ${n} point${n > 1 ? "s" : ""}`;
  return correct ? `${titre}, ${points}.` : `${titre}, ${points}. La bonne réponse : ${bonneReponse}.`;
}
