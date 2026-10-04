import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { sql } from "drizzle-orm";
import { getDb, getDuelDb, type DrizzleDb } from "@/lib/db/client";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { creerPartie } from "@/lib/multi/salle";

let db: DrizzleDb;
let contentDb: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, contentDb, cleanup } = await useTestDb());
  await seedThemes([{ slug: "cg-qcm", name: "QCM", questions: 8 }]);
});

after(() => cleanup());

const compter = async (base: DrizzleDb, table: string) => {
  const rows = await base.all<{ n: number }>(sql.raw(`select count(*) as n from ${table}`));
  return Number(rows[0].n);
};

const tables = async (base: DrizzleDb) => {
  const rows = await base.all<{ name: string }>(sql`select name from sqlite_master where type = 'table'`);
  return new Set(rows.map((r) => r.name));
};

describe("le partage des deux bases", () => {
  it("garde le jeu dans la base de jeu, et rien d'autre", async () => {
    const t = await tables(db);
    // Les tables du duel y restent : il est retiré, son historique non.
    for (const attendue of ["partie", "partie_joueur", "partie_reponse", "duel_session", "duel_answer", "duel_match"]) {
      assert.ok(t.has(attendue), `${attendue} devrait vivre dans la base de jeu`);
    }
    for (const interdite of ["quiz_question", "document", "entity_type"]) {
      assert.equal(t.has(interdite), false, `${interdite} appartient au contenu, pas au jeu`);
    }
  });

  it("garde le contenu dans la base de contenu", async () => {
    const t = await tables(contentDb);
    for (const attendue of ["quiz_question", "document", "entity_type"]) {
      assert.ok(t.has(attendue), `${attendue} devrait vivre dans la base de contenu`);
    }
  });

  it("n'écrit plus une seule ligne de jeu dans la base de contenu", async () => {
    // Les tables du duel existent encore côté contenu, héritées des
    // migrations de Hyphe ; celles des parties n'y ont jamais été. Une
    // écriture mal aiguillée échouerait donc sur une table absente — c'est
    // ce qui prouve que l'aiguillage fonctionne. Le duel, retiré le 4 octobre
    // 2026, le vérifiait par le silence de ses tables.
    assert.equal((await tables(contentDb)).has("partie"), false, "une table de partie vit côté contenu");
    await creerPartie("pierre", { count: 3, theme: "cg-qcm" });
    assert.ok((await compter(db, "partie")) > 0, "la partie devrait vivre dans la base de jeu");
  });

  it("crée une partie de bout en bout malgré la frontière", async () => {
    // Le tirage lit les questions dans une base et écrit la partie dans
    // l'autre. Si un lecteur de contenu recevait la base de jeu — ce que six
    // appelants faisaient — cette création échouerait sur une table absente.
    const { id } = await creerPartie("pierre", { count: 3, theme: "cg-qcm" });
    assert.ok(id);
  });

  it("chaque domaine a sa propre table de suivi des migrations", async () => {
    // C'est ce qui règle le piège d'horodatage : les deux dépôts n'écrivent
    // plus dans la même table, et une migration de l'un ne peut plus faire
    // sauter celle de l'autre.
    assert.ok((await tables(db)).has("__drizzle_migrations"));
    assert.ok((await tables(contentDb)).has("__drizzle_migrations"));
    assert.notEqual(process.env.TURSO_DUEL_DATABASE_URL, process.env.TURSO_DATABASE_URL);
  });

  it("getDb et getDuelDb ne renvoient pas la même connexion", () => {
    assert.notEqual(getDb(), getDuelDb());
  });
});
