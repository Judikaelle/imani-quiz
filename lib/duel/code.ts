/**
 * Le code qu'on se donne pour se rejoindre.
 *
 * Il existe deux sortes de salons — un duel et un Playoffs — et donc deux
 * colonnes à ne pas heurter, mais une seule façon de fabriquer un code. Les
 * deux fichiers en portaient chacun leur copie, identiques au caractère près,
 * commentaire compris ; `lib/duel/match.ts` le disait même en toutes lettres
 * (« Same scheme as queries.ts's uniqueCode »). Une copie qu'on annonce reste
 * une copie : celle qu'on oublie de suivre est celle qui dérive.
 */

/**
 * Sans 0 ni O, sans 1 ni I : un code se dicte à voix haute, et ces quatre-là
 * s'échangent à l'oreille comme à l'œil.
 *
 * Les deux copies d'origine annonçaient « no 0/O/1/I/L » — mais le L y était,
 * et y reste : l'alphabet est conservé tel quel plutôt que corrigé au passage,
 * parce qu'un code est un objet qu'on se lit, pas une constante interne. Le
 * retirer se décide, ça ne se glisse pas dans une extraction.
 */
const CARACTERES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Assez d'essais pour qu'une collision soit une anomalie, assez peu pour ne pas boucler sur une base en panne. */
const ESSAIS = 10;

export function codeAleatoire(longueur = 5): string {
  let code = "";
  for (let i = 0; i < longueur; i++) code += CARACTERES[Math.floor(Math.random() * CARACTERES.length)];
  return code;
}

/**
 * Un code que personne n'a déjà, dans la colonne que l'appelant interroge.
 *
 * Le test d'existence est passé plutôt que la table : c'est la seule chose qui
 * diffère entre les deux salons, et ça évite de faire voyager un type Drizzle
 * générique pour trois lignes.
 *
 * `quoi` ne sert qu'au message : « Impossible de générer un code de duel
 * unique » et « …de match unique » ne s'enquêtent pas au même endroit.
 */
export async function codeUnique(dejaPris: (code: string) => Promise<boolean>, quoi: string): Promise<string> {
  for (let essai = 0; essai < ESSAIS; essai++) {
    const code = codeAleatoire();
    if (!(await dejaPris(code))) return code;
  }
  throw new Error(`Impossible de générer un code de ${quoi} unique`);
}
