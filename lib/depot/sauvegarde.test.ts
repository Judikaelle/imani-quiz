import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { type Client, createClient } from "@libsql/client";
import type { DrizzleDb } from "@/lib/db/client";
import { baseDeQuestionsASauvegarder, ecrireSauvegarde, exporterLaBase, nomDeSauvegarde } from "@/lib/depot/sauvegarde";
import { useTestDb } from "@/lib/test-support/db";
import { poserPartie } from "@/lib/test-support/parties";

describe("la sauvegarde de la base de jeu", () => {
  it("deux sauvegardes du même jour ne portent pas le même nom", () => {
    // Le nom ne portait que le jour : relancer la sauvegarde après une
    // migration ratée remplaçait la copie saine du matin par la base abîmée.
    const url = "libsql://jeu-pierre.turso.io";
    assert.notEqual(
      nomDeSauvegarde(url, new Date("2026-10-04T06:00:00Z")),
      nomDeSauvegarde(url, new Date("2026-10-04T18:30:00Z")),
    );
  });

  it("dit dans son nom quelle base a été lue", () => {
    // Prise avec le mauvais fichier d'environnement, une sauvegarde de la base
    // locale ressemblait trait pour trait à celle de la production.
    const quand = new Date("2026-10-04T06:00:00Z");
    assert.equal(nomDeSauvegarde("libsql://jeu-pierre.turso.io", quand), "duel-jeu-pierre.turso.io-2026-10-04T06-00-00Z.sql");
    assert.equal(nomDeSauvegarde("file:./data/duel.db", quand), "duel-locale-2026-10-04T06-00-00Z.sql");
  });

  it("ne confond pas la base de questions avec la base de jeu", () => {
    const quand = new Date("2026-11-23T06:00:00Z");
    assert.equal(
      nomDeSauvegarde("libsql://tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io", quand, "questions"),
      "questions-tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io-2026-11-23T06-00-00Z.sql",
    );
  });

  it("ne remplace jamais une sauvegarde existante", () => {
    const dossier = mkdtempSync(join(tmpdir(), "sauvegarde-"));
    try {
      const chemin = join(dossier, "duel.sql");
      ecrireSauvegarde(chemin, "la copie saine");
      assert.throws(() => ecrireSauvegarde(chemin, "la base abîmée"), { code: "EEXIST" });
      assert.equal(readFileSync(chemin, "utf8"), "la copie saine");
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  });
});

describe("ce que la sauvegarde lit", () => {
  let db: DrizzleDb;
  let cleanup: () => void;
  let jeu: Client;
  before(async () => {
    ({ db, cleanup } = await useTestDb());
    // Une partie finie, ses joueurs et ses réponses : de quoi remplir les
    // tables que la restauration doit rendre telles quelles.
    await poserPartie(db, {
      joueurs: [{ username: "pierre" }, { username: "tony" }],
      questionIds: ["demo-1", "demo-2"],
      reponses: [
        { username: "pierre", questionId: "demo-1", correct: true, confidence: "high" },
        { username: "tony", questionId: "demo-1", correct: false },
        { username: "pierre", questionId: "demo-2", correct: false, confidence: "certain" },
      ],
    });
    jeu = createClient({ url: process.env.TURSO_DUEL_DATABASE_URL! });
  });
  after(() => {
    jeu.close();
    cleanup();
  });

  /** Les appels que fait l'export, dans l'ordre : `execute`, ou `batch:<mode>`. */
  async function exporterEnEcoutant(avantLeLot?: () => Promise<void>) {
    const appels: string[] = [];
    const espion = {
      execute: async (...args: Parameters<Client["execute"]>) => {
        appels.push("execute");
        const rendu = await jeu.execute(...args);
        await avantLeLot?.();
        return rendu;
      },
      batch: async (...args: Parameters<Client["batch"]>) => {
        appels.push(`batch:${args[1] ?? "deferred"}`);
        return jeu.batch(...args);
      },
    } as unknown as Client;
    const exportation = await exporterLaBase(espion, ["-- essai"]);
    return { appels, exportation };
  }

  it("lit toute la base en un seul lot de lecture — un seul instant de la base", async () => {
    // Elle lisait table après table, une quarantaine de requêtes sur quelques
    // secondes : une partie jouée pendant ce temps s'y retrouvait à moitié,
    // ses réponses sans elle. La liste des tables se lit d'abord, pour savoir
    // quoi demander ; tout le reste part dans le lot.
    const { appels } = await exporterEnEcoutant();
    assert.deepEqual(appels, ["execute", "batch:read"]);
  });

  it("se rejoue à l'identique dans une base vierge", async () => {
    const { exportation } = await exporterEnEcoutant();
    const dossier = mkdtempSync(join(tmpdir(), "restauration-"));
    const vierge = createClient({ url: `file:${join(dossier, "vierge.db")}` });
    try {
      await vierge.executeMultiple(exportation.sql);
      for (const { nom, lignes } of exportation.tables) {
        const relues = await vierge.execute(`select count(*) as n from \`${nom}\``);
        assert.equal(Number(relues.rows[0].n), lignes, `${nom} n'a pas toutes ses lignes`);
      }
      const reponses = await vierge.execute("select username, question_id, correct, confidence from partie_reponse order by id");
      assert.deepEqual(
        reponses.rows.map((r) => [r.username, r.question_id, Number(r.correct), r.confidence]),
        [
          ["pierre", "demo-1", 1, "high"],
          ["tony", "demo-1", 0, "medium"],
          ["pierre", "demo-2", 0, "certain"],
        ],
      );
      // Les index aussi, et les migrations reçues : sans elles, db:migrate
      // rejouerait tout sur la base restaurée.
      const index = await vierge.execute("select count(*) as n from sqlite_master where type = 'index' and name = 'partie_reponse_question'");
      assert.equal(Number(index.rows[0].n), 1, "un index n'a pas été recréé");
      assert.ok(exportation.tables.some((t) => t.nom === "__drizzle_migrations" && t.lignes > 0));
    } finally {
      vierge.close();
      rmSync(dossier, { recursive: true, force: true });
    }
  });

  it("refuse une base dont les tables changent pendant la lecture", async () => {
    // Une migration lancée au même moment : la liste lue d'abord ne serait
    // plus celle du lot, et la sauvegarde mêlerait deux schémas.
    await assert.rejects(
      exporterEnEcoutant(() => jeu.execute("create table nouvelle (id integer)").then(() => undefined)),
      /tables ont changé/,
    );
    await jeu.execute("drop table nouvelle");
  });
});

describe("la base de questions sauvegardée avec la base de jeu", () => {
  it("prend celle de Tricky Quiz, et une base locale", () => {
    const tricky = "libsql://tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io";
    assert.deepEqual(baseDeQuestionsASauvegarder(tricky), { url: tricky });
    assert.deepEqual(baseDeQuestionsASauvegarder("file:./data/questions.db"), { url: "file:./data/questions.db" });
  });

  it("refuse une autre base distante, et dit laquelle sans son jeton", () => {
    // .env.secrets.local visait la base de Hyphe jusqu'à la bascule du
    // 23 novembre 2026 : la sauvegarder sous le nom des questions de Tricky
    // Quiz aurait fait croire à une copie qu'on n'avait pas.
    const r = baseDeQuestionsASauvegarder("libsql://hyphe-pierre.turso.io?authToken=jeton-xyz");
    assert.ok("refus" in r);
    assert.match(r.refus, /hyphe-pierre\.turso\.io/);
    assert.doesNotMatch(r.refus, /jeton-xyz/);
    assert.match(r.refus, /\.env\.secrets\.local/);
  });

  it("dit qu'elle manque, plutôt que de se taire", () => {
    const r = baseDeQuestionsASauvegarder(undefined);
    assert.ok("refus" in r);
    assert.match(r.refus, /TURSO_DATABASE_URL/);
  });
});
