import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb, getDuelDb, type DrizzleDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import { viderLeCorpus } from "@/lib/quiz/cache-corpus";

/**
 * Deux bases SQLite jetables pour un fichier de test — une par domaine, comme
 * en production.
 *
 * Le moteur de duel est presque entièrement fait d'arbitrage — qui a le droit
 * d'écrire, quand une manche est réglée, quand le match est fini — et rien de
 * tout ça n'est joignable sans base. Plutôt que d'injecter une abstraction
 * dans du code de production qui n'en a pas besoin, on donne à getDb() un
 * fichier temporaire : c'est le même client libsql qu'en production, avec les
 * mêmes contraintes (les clés étrangères sont actives, voir app/actions.ts).
 *
 * Deux fichiers distincts, et non un seul partagé : c'est la seule façon de
 * vérifier qu'aucune lecture de contenu ne part vers la base de jeu, ni
 * l'inverse. Avec une base unique, une requête mal aiguillée passerait les
 * tests et ne casserait qu'en production.
 *
 * À appeler dans un `before()`, avant tout appel à getDb()/getDuelDb() : ces
 * fonctions mémorisent leurs connexions. Chaque fichier de test tourne dans
 * son propre processus, donc chacun a les siennes.
 */
export async function useTestDb(): Promise<{ db: DrizzleDb; contentDb: DrizzleDb; cleanup: () => void }> {
  const dir = mkdtempSync(join(tmpdir(), "tricky-quiz-test-"));
  process.env.TURSO_DATABASE_URL = `file:${join(dir, "content.db")}`;
  process.env.TURSO_DUEL_DATABASE_URL = `file:${join(dir, "duel.db")}`;

  const contentDb = getDb();
  await migrate(contentDb, { migrationsFolder: "./lib/db/migrations" });
  const db = getDuelDb();
  await migrate(db, { migrationsFolder: "./lib/db/duel-migrations" });

  return { db, contentDb, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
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
  /** Ce qui n'arrive qu'au projecteur : explication, astuce de rétention, notes par proposition. */
  explanation?: string;
  mnemonic?: string;
  choiceNotes?: Record<string, string>;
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
export async function seedThemes(themes: SeededTheme[]): Promise<void> {
  const db = getDb();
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
          explanation: theme.explanation ?? null,
          mnemonic: theme.mnemonic ?? null,
          choiceNotes: theme.choiceNotes ?? null,
        })
        .run();
    }
  }

  // Un thème semé après un premier tirage resterait invisible une minute :
  // le corpus est mémoïsé en mémoire de processus, et un fichier de test qui
  // sème en deux temps verrait ses tests passer ou non selon leur ordre.
  viderLeCorpus();
}
