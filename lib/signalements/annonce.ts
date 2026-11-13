/**
 * Ce qu'on dit à qui vient de lever ou de baisser un drapeau.
 *
 * Le bouton ne disait rien : on cliquait, la bordure changeait de couleur, et
 * c'était tout. Deux doutes restaient — est-ce que c'est parti ? et qu'est-ce
 * qui se passe maintenant ? — au milieu d'une question chronométrée, le pire
 * moment pour aller vérifier. D'où une annonce brève, en haut de l'écran, qui
 * répond aux deux : c'est enregistré, et voilà où la raison se donnera.
 *
 * Elle ne demande rien et n'attend pas de réponse : rien à fermer, rien à
 * lire absolument. Elle part toute seule.
 */

/** Ce qu'on vient de faire au drapeau. */
export type Geste = "pose" | "retire";

/**
 * D'où l'on signale.
 *
 * Ce n'est pas un détail : « tu diras pourquoi à la fin de la partie » est
 * faux au récapitulatif, puisqu'on y est. La fenêtre des signalements s'y
 * ouvre d'un bouton, juste en dessous — c'est ce qu'il faut dire là.
 */
export type Lieu = "partie" | "recap";

/**
 * Combien de temps l'annonce reste.
 *
 * DEUX SECONDES ET DEMIE NE SUFFISAIENT PAS (Pierre, 13 novembre 2026). Le
 * calcul « une phrase de douze mots se lit en deux secondes et demie » vaut
 * pour qui regarde déjà la phrase ; ici, l'annonce paraît en haut de l'écran
 * pendant qu'on lit une question au milieu. Il faut d'abord remarquer qu'il
 * s'est passé quelque chose, et seulement ensuite lire.
 *
 * Six secondes quatre, soit ASTUCE_MS (lib/multi/trappe.ts) : c'est déjà le
 * temps que le jeu accorde pour lire une phrase qu'on n'attendait pas, celle
 * de l'astuce à la fin d'une trappe. Un repère éprouvé vaut mieux qu'un
 * nombre choisi au jugé, et l'annonce est plus courte qu'une astuce.
 *
 * Toujours moins que les dix secondes d'une question : elle ne déborde donc
 * pas sur la suivante, où elle se lirait comme la concernant.
 */
export const DUREE_MS = 6_400;

/**
 * Le texte de l'annonce.
 *
 * « Signalée » s'accorde avec la question, pas avec qui joue : l'écriture
 * épicène du jeu est sauve (voir lib/a11y/inclusive.test.ts).
 */
export function annonceDe(geste: Geste, ou: Lieu = "partie"): string {
  if (geste === "retire") return "Signalement retiré.";
  return ou === "recap"
    ? "🚩 Question signalée — dis pourquoi dans la fenêtre des signalements."
    : "🚩 Question signalée — tu diras pourquoi à la fin de la partie.";
}
