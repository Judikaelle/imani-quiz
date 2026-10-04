import { migrate } from "drizzle-orm/libsql/migrator";
import { exigerUneBaseLocale } from "./cible";
import { getDb } from "./client";

// La base de contenu appartient à Hyphe, qui la migre depuis son dépôt. Ces
// migrations-ci ne servent qu'à monter une base de contenu LOCALE — tests,
// parcours, démarrage rapide — et le script refuse toute autre cible : il
// migrait sans regarder, et répondait « Migrations applied. » exactement
// comme en local.
//
// Not top-level await: this script runs via `npx tsx`, which transforms to
// CJS and doesn't support top-level await.
async function main() {
  const url = exigerUneBaseLocale(process.env.TURSO_DATABASE_URL, "Migration de la base de contenu");
  console.log("Base de contenu LOCALE :", url);
  await migrate(getDb(), { migrationsFolder: "./lib/db/migrations" });
  console.log("Migrations de contenu appliquées.");
}

main();
