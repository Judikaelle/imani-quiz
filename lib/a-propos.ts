/**
 * Les liens de l'écran « À propos », écrits une seule fois.
 *
 * Tous deux sont vides pour l'instant, et c'est voulu : le dépôt est encore
 * privé — un lien vers lui rendrait une page 404 à quiconque n'y a pas accès —
 * et la page de soutien n'existe pas encore. L'écran et le menu lisent ces
 * valeurs : les renseigner ici suffit à faire paraître les deux boutons, sans
 * toucher à la mise en page.
 */

/** L'adresse publique du code. À renseigner le jour où le dépôt s'ouvre. */
export const LIEN_DU_CODE: string | null = null;

/** La page de soutien — Patreon ou autre. À renseigner quand elle existe. */
export const LIEN_DE_SOUTIEN: string | null = null;

/** L'ancre de la carte « Soutenir », que le bouton du menu vise tant qu'il n'a pas de lien. */
export const ANCRE_SOUTIEN = "soutenir";

/**
 * Où mène le bouton « Soutenir » du menu.
 *
 * Droit à la page de soutien quand elle existe ; sinon à la carte qui dit
 * qu'elle arrive — un bouton qui ne mène nulle part se clique une fois, et
 * plus jamais.
 */
export function destinationDuSoutien(lien: string | null = LIEN_DE_SOUTIEN): { href: string; externe: boolean } {
  return lien ? { href: lien, externe: true } : { href: `/a-propos#${ANCRE_SOUTIEN}`, externe: false };
}
