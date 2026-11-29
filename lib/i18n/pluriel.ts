import { LOCALE_INTL, type Langue } from "./langues";

type Formes = { one?: string; few?: string; many?: string; other: string };

/** Choisit la forme que la langue réclame pour `n`; `#` y devient `n`. */
export function pluriel(langue: Langue, n: number, formes: Formes): string {
  const categorie = new Intl.PluralRules(LOCALE_INTL[langue]).select(n);
  const forme = (categorie === "one" || categorie === "few" || categorie === "many" ? formes[categorie] : undefined) ?? formes.other;
  return forme.replaceAll("#", String(n));
}
