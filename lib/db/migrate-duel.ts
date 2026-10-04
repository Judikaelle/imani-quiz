import { migrate } from "drizzle-orm/libsql/migrator";
import { adresseDeLaBaseDeJeu } from "./cible";
import { getDuelDb } from "./client";

// La base de jeu, la seule que Tricky Quiz migre. Le contenu appartient à
// Hyphe : lib/db/migrations n'est plus appliqué d'ici, il ne sert qu'à monter
// une base de contenu en local (voir npm run db:migrate:content).
//
// Pas de top-level await : ce script tourne via tsx, qui transpile en CJS.
async function main() {
  // Le même repli que `getDuelDb()` : sans base de jeu déclarée, le jeu lit
  // et écrit la base de contenu, et c'est donc elle qu'il faut migrer. Exiger
  // la variable ici cassait la première commande du démarrage rapide, qui n'en
  // déclare qu'une — et l'app, elle, démarrait quand même, sur des tables de
  // duel qui n'existaient nulle part.
  //
  // Pour un fichier local seulement : sur une base de contenu distante, ce
  // repli appliquait les migrations de jeu dans la table de suivi de Hyphe,
  // qui aurait ensuite sauté ses propres migrations plus anciennes.
  // adresseDeLaBaseDeJeu lève alors, avant d'avoir rien touché.
  const url = adresseDeLaBaseDeJeu(process.env);
  if (!url) {
    // Dire COMMENT, et pas seulement QUOI. `npm run db:migrate` ne charge
    // aucun fichier d'environnement : il faut le nommer, et le choix du
    // fichier est le choix de la base qu'on va modifier. Sans cette phrase, on
    // lit le message, on ouvre le script, on cherche où vivent les adresses —
    // et on finit par migrer la mauvaise base sans s'en apercevoir, puisque
    // les deux répondent « Migrations de jeu appliquées ».
    throw new Error(
      [
        "Aucune base de jeu déclarée : ni TURSO_DUEL_DATABASE_URL ni TURSO_DATABASE_URL.",
        "",
        "Ce script ne charge aucun fichier d'environnement — nommer celui qu'on vise :",
        "  npx tsx --env-file=.env.local        lib/db/migrate-duel.ts   # la base locale (TURSO_DUEL_DATABASE_URL=file:…)",
        "  npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts  # la base de production",
        "",
        "Et sur la production, une sauvegarde d'abord : npm run sauvegarde.",
      ].join("\n"),
    );
  }
  console.log(url.startsWith("file:") ? "Base de jeu LOCALE :" : "Base de jeu DISTANTE :", url);
  await migrate(getDuelDb(), { migrationsFolder: "./lib/db/duel-migrations" });
  console.log("Migrations de jeu appliquées.");
}

main();
