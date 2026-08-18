import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb } from "./client";

// Not top-level await: this script runs via `npx tsx`, which transforms to
// CJS and doesn't support top-level await.
async function main() {
  const db = getDb();
  await migrate(db, { migrationsFolder: "./lib/db/migrations" });
  console.log("Migrations applied.");
}

main();
