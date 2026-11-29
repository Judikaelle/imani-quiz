import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { createClient } from "@libsql/client";
import { en } from "./en";
import { feuillesOrphelines } from "./dictionnaire";
import { nomDeMatiere } from "./matieres";

describe("nomDeMatiere", () => {
  it("rend la traduction quand elle existe", () => {
    assert.equal(nomDeMatiere("cg-histoire", "Histoire", "en"), "History");
  });
  it("retombe sur le nom de la base sans traduction", () => {
    assert.equal(nomDeMatiere("cg-inconnue", "Inconnue", "en"), "Inconnue");
  });
  it("garde le français tel que la base le donne", () => {
    assert.equal(nomDeMatiere("cg-histoire", "Histoire", "fr"), "Histoire");
  });
  it("ne prend pas les slugs de matières pour des feuilles orphelines", () => {
    assert.deepEqual(feuillesOrphelines(en), []);
  });
});

const BASE = "data/questions.db";

describe("couverture des matières", { skip: existsSync(BASE) ? false : `${BASE} absente : couverture non vérifiée` }, () => {
  it("chaque matière de la base a son nom anglais", async () => {
    const db = createClient({ url: `file:${BASE}` });
    const { rows } = await db.execute(
      `select distinct e.slug from quiz_question q
       join document d on d.id = q.document_id
       join document_type dt on dt.document_id = d.id
       join entity_type e on e.id = dt.type_id
       where e.slug like 'cg-%'`,
    );
    db.close();
    const manquants = rows.map((r) => String(r.slug)).filter((s) => !en.matieres?.[s]);
    assert.deepEqual(manquants, []);
  });
});
