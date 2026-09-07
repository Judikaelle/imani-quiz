import { migrate } from "drizzle-orm/libsql/migrator";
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
  const url = process.env.TURSO_DUEL_DATABASE_URL || process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error("Ni TURSO_DUEL_DATABASE_URL ni TURSO_DATABASE_URL ne sont posées.");
  console.log("Base de jeu :", url);
  await migrate(getDuelDb(), { migrationsFolder: "./lib/db/duel-migrations" });
  console.log("Migrations de jeu appliquées.");
}

main();
