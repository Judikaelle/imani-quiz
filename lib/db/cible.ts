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

/**
 * Les bases de questions distantes qui appartiennent à Tricky Quiz — et elles
 * seules, par leur nom d'hôte entier.
 *
 * Les questions de culture générale passent de Hyphe à Tricky Quiz, dans une
 * base à lui (décision de Pierre des 20 et 21 novembre 2026,
 * docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md). Sa
 * migration doit être permise ; celle de la base de Hyphe, toujours refusée.
 * Le script est le même, et seul le fichier d'environnement dit laquelle il
 * vise : la liste est le seul moyen de les distinguer qui ne dépende pas
 * d'une bonne lecture de ce fichier.
 *
 * Ajouter une base ici, c'est dire qu'elle appartient à Tricky Quiz. Ça passe
 * par un commit.
 */
export const BASES_DE_QUESTIONS_DE_TRICKY: readonly string[] = ["tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io"];

/** Accepte un fichier local, ou une base de questions de Tricky Quiz ; refuse tout le reste. */
export function exigerUneBaseDeQuestionsDeTricky(url: string | undefined, quoi: string): string {
  if (!url) throw new Error(`${quoi} : TURSO_DATABASE_URL n'est pas déclarée.`);
  if (estLocale(url)) return url;
  let hote = "";
  try {
    hote = new URL(url).host;
  } catch {
    // Une adresse illisible n'est pas une base qu'on reconnaît.
  }
  if (BASES_DE_QUESTIONS_DE_TRICKY.includes(hote)) return url;
  throw new Error(
    [
      `${quoi} : refusé sur ${url.split("?")[0]}.`,
      "",
      "Seules les bases de questions de Tricky Quiz se migrent d'ici, nommément",
      "(BASES_DE_QUESTIONS_DE_TRICKY, lib/db/cible.ts). Une autre base distante est",
      "celle de Hyphe, qui se migre depuis son propre dépôt — ou une erreur de",
      "fichier d'environnement.",
    ].join("\n"),
  );
}
