/**
 * Quelle base un client, une migration ou un semis s'apprêtent à toucher.
 *
 * La base de contenu appartient à Hyphe : Tricky Quiz y lit les questions et
 * y écrit les statistiques de séance, et rien d'autre. Elle n'était protégée
 * que par la discipline. Trois chemins pouvaient y écrire bien davantage :
 *
 * - le repli de `getDuelDb()` sur TURSO_DATABASE_URL quand la base de jeu
 *   n'est pas déclarée — en production comme en local, sans rien dire ;
 * - le même repli dans lib/db/migrate-duel.ts, qui aurait appliqué les
 *   migrations de jeu dans la table de suivi de Hyphe ;
 * - lib/db/migrate.ts et scripts/semer-e2e.ts, qui migrent et sèment une
 *   base de contenu sans regarder laquelle.
 *
 * Le repli reste, mais pour un fichier local seulement : c'est le démarrage
 * rapide du README, qui ne déclare qu'une base. Sur une base distante, une
 * base de jeu absente est une erreur de configuration, et elle se dit.
 */

export function estLocale(url: string): boolean {
  return url.startsWith("file:");
}

/**
 * L'adresse de la base de jeu, ou une erreur qui dit quoi faire.
 *
 * Rend null quand aucune base n'est déclarée du tout : l'appelant décide du
 * message, qui n'est pas le même pour l'application et pour une migration.
 */
export function adresseDeLaBaseDeJeu(env: Record<string, string | undefined>): string | null {
  const jeu = env.TURSO_DUEL_DATABASE_URL;
  if (jeu) return jeu;
  const contenu = env.TURSO_DATABASE_URL;
  if (!contenu) return null;
  if (!estLocale(contenu)) {
    throw new Error(
      [
        "TURSO_DUEL_DATABASE_URL n'est pas déclarée, et la base de contenu est distante.",
        "",
        "Le jeu ne retombe sur la base de contenu que pour un fichier local : la base",
        "distante appartient à Hyphe, et y écrire les parties — ou y appliquer les",
        "migrations de jeu — abîmerait une autre application.",
        "",
        "Déclarer la base de jeu (TURSO_DUEL_DATABASE_URL), ou nommer le bon fichier",
        "d'environnement.",
      ].join("\n"),
    );
  }
  return contenu;
}

/** Refuse une base distante pour une opération qui ne vaut qu'en local. */
export function exigerUneBaseLocale(url: string | undefined, quoi: string): string {
  if (!url) throw new Error(`${quoi} : TURSO_DATABASE_URL n'est pas déclarée.`);
  if (!estLocale(url)) {
    throw new Error(
      [
        `${quoi} : refusé sur une base distante (${url.split("?")[0]}).`,
        "",
        "La base de contenu distante appartient à Hyphe, qui la migre depuis son propre",
        "dépôt. Ici, ces migrations et ce semis ne servent qu'à monter une base locale",
        "— un fichier `file:` — pour les tests, les parcours et le démarrage rapide.",
      ].join("\n"),
    );
  }
  return url;
}
