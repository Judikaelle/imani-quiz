import { LOCALE_INTL, type Langue } from "@/lib/i18n/langues";

/**
 * Les dates d'historique, dans le fuseau de qui les lit.
 *
 * Les écrans serveur formataient dans le fuseau de la machine qui les rend :
 * UTC chez Vercel. Une séance lancée le 1er octobre à 0 h 30, heure de Paris,
 * s'affichait « 30/09 », et les composants client ne tombaient pas d'accord
 * avec leur propre rendu serveur. `DateLocale` (components/ui/date-locale.tsx)
 * rend l'heure de Paris côté serveur et à l'hydratation, puis le navigateur la
 * réécrit dans son propre fuseau.
 */

/** Le fuseau du rendu serveur et de l'hydratation : celui des joueurs, le plus souvent. */
export const FUSEAU_DU_SERVEUR = "Europe/Paris";

/** Sans `timeZone`, celui de la machine qui formate — le navigateur, côté client. */
export function dateLisible(
  ms: number,
  options: Intl.DateTimeFormatOptions,
  timeZone?: string,
  langue: Langue = "fr",
): string {
  return new Date(ms).toLocaleString(LOCALE_INTL[langue], timeZone ? { ...options, timeZone } : options);
}
