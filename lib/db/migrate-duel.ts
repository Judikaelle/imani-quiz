import { migrate } from "drizzle-orm/libsql/migrator";
import { getDuelDb } from "./client";

// La base de jeu, la seule que Tricky Quiz migre. Le contenu appartient à
// Hyphe : lib/db/migrations n'est plus appliqué d'ici, il ne sert qu'à monter
// une base de contenu en local (voir npm run db:migrate:content).
//
// Pas de top-level await : ce script tourne via tsx, qui transpile en CJS.
async function main() {
  const url = process.env.TURSO_DUEL_DATABASE_URL;
  if (!url) throw new Error("TURSO_DUEL_DATABASE_URL env var is not set");
  console.log("Base de jeu :", url);
  await migrate(getDuelDb(), { migrationsFolder: "./lib/db/duel-migrations" });
  console.log("Migrations de jeu appliquées.");
}

main();
