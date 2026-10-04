import { writeFileSync } from "node:fs";

/**
 * Le nom d'une sauvegarde : la base lue, puis l'instant, à la seconde (UTC).
 *
 * Il ne portait que le jour, `duel-AAAA-MM-JJ.sql`, et la sauvegarde
 * s'écrivait par-dessus l'existant : la relancer après une migration ratée
 * remplaçait la copie saine du matin par celle de la base abîmée — la seule
 * copie, puisque Turso n'en garde aucune sur l'offre gratuite.
 *
 * La base y figure parce que rien d'autre ne la disait : prise avec le mauvais
 * fichier d'environnement, une sauvegarde de la base locale ressemblait trait
 * pour trait à celle de la production.
 */
export function nomDeSauvegarde(url: string, quand: Date): string {
  const instant = `${quand.toISOString().slice(0, 19).replace(/:/g, "-")}Z`;
  return `duel-${baseLue(url)}-${instant}.sql`;
}

/** « locale » pour un fichier, l'hôte pour une base hébergée. */
function baseLue(url: string): string {
  if (url.startsWith("file:")) return "locale";
  try {
    return new URL(url).hostname.replace(/[^a-z0-9.-]/gi, "-") || "distante";
  } catch {
    return "distante";
  }
}

/**
 * Écrit une sauvegarde sans jamais en remplacer une autre.
 *
 * `wx` refuse un fichier qui existe déjà : deux sauvegardes lancées dans la
 * même seconde s'arrêtent sur une erreur plutôt que de s'écraser.
 */
export function ecrireSauvegarde(chemin: string, contenu: string): void {
  writeFileSync(chemin, contenu, { encoding: "utf8", flag: "wx" });
}
