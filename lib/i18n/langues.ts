/** Les langues de l'interface, et le choix de celle qu'on sert. */
export const LANGUES = ["fr", "en", "es"] as const;
export type Langue = (typeof LANGUES)[number];

/** Ce qu'on sert quand rien n'est demandé, ou rien de connu. */
export const LANGUE_DE_REPLI: Langue = "en";

/** Chaque langue s'écrit dans sa propre langue. */
export const NOMS_DES_LANGUES: Record<Langue, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
};

export const COOKIE_LANGUE = "tq-langue";

/** Le code que `Intl` attend pour chaque langue. */
export const LOCALE_INTL: Record<Langue, string> = {
  fr: "fr-FR",
  en: "en",
  es: "es",
};

/** « 1,5 » en français et en espagnol, « 1.5 » en anglais. */
export const separateurDecimal = (langue: Langue): string => (langue === "en" ? "." : ",");

export function estLangue(x: unknown): x is Langue {
  return typeof x === "string" && (LANGUES as readonly string[]).includes(x);
}

/**
 * Le cookie d'abord, s'il nomme une langue connue ; sinon l'en-tête
 * `Accept-Language`, par poids décroissant (1 par défaut, `en-US` vaut `en`) ;
 * sinon le repli.
 */
export function choisirLangue(cookie: string | undefined, acceptLanguage: string | null): Langue {
  if (estLangue(cookie)) return cookie;
  if (acceptLanguage) {
    const demandees = acceptLanguage
      .split(",")
      .map((morceau, rang) => {
        const [balise, ...params] = morceau.trim().split(";");
        const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
        const poids = q === undefined ? 1 : Number(q.slice(2));
        return { code: balise.trim().toLowerCase().split("-")[0], poids: Number.isFinite(poids) ? poids : 0, rang };
      })
      .filter((d) => d.poids > 0)
      .sort((a, b) => b.poids - a.poids || a.rang - b.rang);
    const trouvee = demandees.find((d) => estLangue(d.code));
    if (trouvee) return trouvee.code as Langue;
  }
  return LANGUE_DE_REPLI;
}

/**
 * La langue où se joue une partie enregistrée. Le français par défaut — et non
 * le repli de l'interface : toutes les parties d'avant le 4 décembre 2026 se
 * sont jouées en français, et une valeur inconnue ne doit pas en changer le
 * texte.
 */
export function langueDeLaPartie(partie: { langue?: string | null }): Langue {
  return estLangue(partie.langue) ? partie.langue : "fr";
}
