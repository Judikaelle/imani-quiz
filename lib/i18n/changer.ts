import { COOKIE_LANGUE, type Langue } from "@/lib/i18n/langues";

const UN_AN = 60 * 60 * 24 * 365;

/** Pose la langue choisie : un cookie d'un an, que le serveur lit à chaque requête. */
export function ecrireLangue(langue: Langue): void {
  document.cookie = `${COOKIE_LANGUE}=${langue}; max-age=${UN_AN}; path=/; SameSite=Lax`;
}
