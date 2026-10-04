import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * Bien au-delà de toute réponse attendue — un nom, une date, un lieu —, et
 * bien en deçà du mégaoctet qu'admet le corps d'une action serveur.
 */
export const LONGUEUR_MAX_D_UNE_REPONSE = 200;

/**
 * Un choix qu'on a pu faire à l'écran, et rien d'autre.
 *
 * Le serveur enregistrait `choice` tel qu'il arrivait. Or ce texte revient aux
 * autres : la révélation d'une royale fait une tuile par choix distinct, le
 * projecteur du Multijoueur aussi. Un appel fait à la main — la session y
 * suffit — affichait donc n'importe quel texte, de n'importe quelle longueur,
 * sur les cinquante écrans d'une royale, et l'écrivait en base et dans chaque
 * sauvegarde.
 *
 * En QCM, l'une des propositions, telle qu'affichée : l'écran les tire de
 * `choices`, il n'en envoie pas d'autre. En réponse libre, un texte de
 * longueur raisonnable.
 */
export function choixRecevable(question: Pick<SessionQuestion, "mode" | "choices">, choice: unknown): choice is string {
  if (typeof choice !== "string" || choice.length > LONGUEUR_MAX_D_UNE_REPONSE) return false;
  if (question.mode === "qcm" && question.choices) return question.choices.includes(choice);
  return true;
}
