import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb, type DrizzleDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";

/**
 * Une base SQLite jetable pour un fichier de test.
 *
 * Le moteur de duel est presque entièrement fait d'arbitrage — qui a le droit
 * d'écrire, quand une manche est réglée, quand le match est fini — et rien de
 * tout ça n'est joignable sans base. Plutôt que d'injecter une abstraction
 * dans du code de production qui n'en a pas besoin, on donne à getDb() un
 * fichier temporaire : c'est le même client libsql qu'en production, avec les
 * mêmes contraintes (les clés étrangères sont actives, voir app/actions.ts).
 *
 * À appeler dans un `before()`, avant tout appel à getDb() : ce dernier lit
 * la variable d'environnement une fois puis mémorise la connexion. Chaque
 * fichier de test tourne dans son propre processus, donc chacun a la sienne.
 */
export async function useTestDb(): Promise<{ db: DrizzleDb; cleanup: () => void }> {
  const dir = mkdtempSync(join(tmpdir(), "tricky-quiz-test-"));
  process.env.TURSO_DATABASE_URL = `file:${join(dir, "test.db")}`;
  const db = getDb();
  await migrate(db, { migrationsFolder: "./lib/db/migrations" });
  return { db, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

export interface SeededTheme {
  slug: string;
  name: string;
  /** Combien de questions ce thème doit porter — il en faut assez pour que le tirage d'une manche aboutisse. */
  questions: number;
  /** Le tirage filtre sur le mode, donc un duel « texte libre » a besoin d'un thème semé en libre. */
  mode?: "qcm" | "libre";
  /** Bonne réponse commune à toutes les questions du thème. */
  answer?: string;
}

/**
 * Remplit le pool de questions « réel » (celui de Hyphe) avec des thèmes
 * jouables. Les slugs doivent commencer par `cg-` pour entrer dans le tirage
 * aléatoire, qui ne pioche que dans la culture générale.
 *
 * Toutes les questions d'un thème partagent la même bonne réponse ("A" par
 * défaut), ce qui rend l'arbitrage vérifiable sans avoir à relire ce qui a
 * été tiré.
 */
export async function seedThemes(db: DrizzleDb, themes: SeededTheme[]): Promise<void> {
  for (const theme of themes) {
    // Identifiants dérivés du slug, pas de l'index : un fichier de test qui
    // sème en deux fois entrerait sinon en collision de clé primaire.
    const typeId = `type-${theme.slug}`;
    const docId = `doc-${theme.slug}`;
    await db.insert(entityType).values({ id: typeId, slug: theme.slug, name: theme.name }).run();
    await db
      .insert(document)
      .values({ id: docId, title: theme.name, slug: `doc-${theme.slug}`, contentJson: {} })
      .run();
    await db.insert(documentType).values({ documentId: docId, typeId }).run();
    const mode = theme.mode ?? "qcm";
    const answer = theme.answer ?? "A";
    for (let q = 0; q < theme.questions; q++) {
      await db
        .insert(quizQuestion)
        .values({
          id: `${theme.slug}-q${q}`,
          documentId: docId,
          mode,
          question: `${theme.name} — question ${q} ?`,
          choices: mode === "qcm" ? [answer, "B", "C", "D"] : null,
          answer,
        })
        .run();
    }
  }
}
