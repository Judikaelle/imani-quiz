import { migrate } from "drizzle-orm/libsql/migrator";
import { estLocale, exigerUneBaseDeQuestionsDeTricky } from "./cible";
import { getDb } from "./client";

// La base de questions. Elle appartenait à Hyphe, qui la migrait depuis son
// dépôt, et ce script ne servait qu'à monter une base LOCALE — tests,
// parcours, démarrage rapide. Depuis le 20 novembre 2026, les questions de
// culture générale passent à Tricky Quiz dans une base à lui : le script la
// migre aussi, nommément, et refuse toute autre base distante — celle de
// Hyphe d'abord (voir exigerUneBaseDeQuestionsDeTricky, lib/db/cible.ts). Il
// migrait autrefois sans regarder, et répondait « Migrations applied. »
// exactement comme en local.
//
// Not top-level await: this script runs via `npx tsx`, which transforms to
// CJS and doesn't support top-level await.
async function main() {
  // Un fichier local, ou la base de questions de Tricky Quiz — jamais celle
  // de Hyphe (voir exigerUneBaseDeQuestionsDeTricky).
  const url = exigerUneBaseDeQuestionsDeTricky(process.env.TURSO_DATABASE_URL, "Migration de la base de questions");
  console.log(estLocale(url) ? "Base de questions LOCALE :" : "Base de questions DISTANTE :", url.split("?")[0]);
  await migrate(getDb(), { migrationsFolder: "./lib/db/migrations" });
  console.log("Migrations de la base de questions appliquées.");
}

main();
