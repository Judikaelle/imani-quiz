/**
 * Les liens de l'écran « À propos », écrits une seule fois.
 *
 * Tous deux sont vides pour l'instant, et c'est voulu : le dépôt est encore
 * privé — un lien vers lui rendrait une page 404 à quiconque n'y a pas accès —
 * et la page de soutien n'existe pas encore. L'écran les lit : les renseigner
 * ici suffit à faire paraître les deux boutons, sans toucher à la mise en page.
 *
 * LE SOUTIEN NE VIT QUE LÀ. Un bouton « Soutenir le projet » s'est tenu un
 * temps sous le menu principal ; il en est reparti : c'est la page qui dit ce
 * qu'est le projet qui peut demander de le soutenir, pas l'écran d'où l'on
 * part jouer.
 */

/** L'adresse publique du code. À renseigner le jour où le dépôt s'ouvre. */
export const LIEN_DU_CODE: string | null = null;

/** La page de soutien — Patreon ou autre. À renseigner quand elle existe. */
export const LIEN_DE_SOUTIEN: string | null = null;

/** L'ancre de la carte « Soutenir », pour qui voudrait y mener directement. */
export const ANCRE_SOUTIEN = "soutenir";
