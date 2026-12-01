import { LOCALE_INTL, type Langue } from "./langues";

type Formes = { one?: string; few?: string; many?: string; other: string };

/**
 * Choisit la forme que la langue réclame pour `n`; `#` y devient `n`.
 * `options` : comment `n` s'affiche — « 1.0 » demande le pluriel en anglais
 * (`{ minimumFractionDigits: 1 }`), « 1 » non.
 */
export function pluriel(langue: Langue, n: number, formes: Formes, options?: Intl.PluralRulesOptions): string {
  const categorie = new Intl.PluralRules(LOCALE_INTL[langue], options).select(n);
  const forme = (categorie === "one" || categorie === "few" || categorie === "many" ? formes[categorie] : undefined) ?? formes.other;
  return forme.replaceAll("#", String(n));
}
