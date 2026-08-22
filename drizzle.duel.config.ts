import { defineConfig } from "drizzle-kit";

// La base de jeu, la seule que Tricky Quiz migre. Le contenu (questions,
// documents, types) appartient à Hyphe et se migre depuis son dépôt.
export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/duel-schema.ts",
  out: "./lib/db/duel-migrations",
  dbCredentials: {
    url: process.env.TURSO_DUEL_DATABASE_URL ?? "./data/duel.db",
  },
});
