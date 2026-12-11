/**
 * Les liens de l'écran « À propos », écrits une seule fois.
 *
 * Le lien du code est posé depuis le 11 décembre 2026 (décision de Pierre),
 * avant que le dépôt ne s'ouvre : tant qu'il reste privé, il rend une page
 * 404 à quiconque n'y a pas accès — l'ouvrir est la prochaine étape. Le
 * soutien passe par Ko-fi depuis le 11 décembre 2026. L'écran les lit : les renseigner ici suffit
 * à faire paraître les deux boutons, sans toucher à la mise en page.
 *
 * LE SOUTIEN NE VIT QUE LÀ. Un bouton « Soutenir le projet » s'est tenu un
 * temps sous le menu principal ; il en est reparti : c'est la page qui dit ce
 * qu'est le projet qui peut demander de le soutenir, pas l'écran d'où l'on
 * part jouer.
 */

/** L'adresse du code. shortcut: dépôt encore privé (404 pour le public), le rendre public sur GitHub. */
export const LIEN_DU_CODE: string | null = "https://github.com/Judikaelle/tricky-quiz";

/** La page de soutien. */
export const LIEN_DE_SOUTIEN: string | null = "https://ko-fi.com/imaniquiz";

/** L'ancre de la carte « Soutenir », pour qui voudrait y mener directement. */
export const ANCRE_SOUTIEN = "soutenir";
