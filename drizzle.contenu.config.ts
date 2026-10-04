import { defineConfig } from "drizzle-kit";

// La base de CONTENU, qui appartient à Hyphe. Ce fichier s'appelait
// drizzle.config.ts — le nom que drizzle-kit prend sans qu'on le lui dise :
// un `npx drizzle-kit push` ou `generate` lancé sans option visait donc tout
// schema.ts, tables de jeu comprises, sur la base désignée par
// TURSO_DATABASE_URL. Renommé, il ne sert qu'à qui le nomme. La base de jeu a
// le sien, drizzle.duel.config.ts, et c'est lui que `npm run db:generate` lit.

export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? "./data/tricky-quiz.db",
  },
});
