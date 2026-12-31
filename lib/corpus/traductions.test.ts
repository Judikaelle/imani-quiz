import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { useTestDb, seedThemes } from "@/lib/test-support/db";
import { defautsDuLotTraduit, ecrireLesTraductions, lignesDuLot, type QuestionTraduite, reporterDansLeLot } from "./traductions";

const bonne = (id: string, plus: Partial<QuestionTraduite> = {}): QuestionTraduite => ({
  id,
  statut: "traduite",
  enonce: "Which planet is the largest?",
  reponse: "Jupiter",
  choix: ["Jupiter", "Saturn", "Neptune", "Mars"],
  notesParChoix: { Saturn: "Second largest." },
  explication: "Jupiter is the largest.\n\nSource: https://example.org",
  astuce: "JUPITER is JUMBO.",
  ...plus,
});

describe("un lot de traductions", () => {
  it("passe quand il tient les règles du corpus", () => {
    assert.deepEqual(defautsDuLotTraduit([bonne("a"), bonne("b", { notesParChoix: null, astuce: null })]), []);
  });

  it("refuse la bonne réponse ailleurs qu'en tête", () => {
    const d = defautsDuLotTraduit([bonne("a", { choix: ["Saturn", "Jupiter", "Neptune", "Mars"] })]);
    assert.ok(d.some((x) => x.includes("pas en tête")), d.join("\n"));
  });

  it("refuse une proposition de plus de 60 caractères, une astuce de plus de 100", () => {
    const d = defautsDuLotTraduit([bonne("a", { choix: ["Jupiter", "S".repeat(61), "Neptune", "Mars"], astuce: "x".repeat(101) })]);
    assert.ok(d.some((x) => x.includes("proposition de 61")), d.join("\n"));
    assert.ok(d.some((x) => x.includes("astuce de 101")), d.join("\n"));
  });

  it("refuse une note posée sur autre chose qu'une mauvaise proposition", () => {
    // Le cas des traductions : la clé reste en français, et la note ne
    // s'afficherait jamais.
    const d = defautsDuLotTraduit([bonne("a", { notesParChoix: { Saturne: "…" } })]);
    assert.ok(d.some((x) => x.includes("Saturne")), d.join("\n"));
  });

  it("refuse une question à adapter qui ne dit pas pourquoi, et un doublon", () => {
    const d = defautsDuLotTraduit([bonne("a", { statut: "a-adapter" }), bonne("a")]);
    assert.ok(d.some((x) => x.includes("sans raison")), d.join("\n"));
    assert.ok(d.some((x) => x.includes("en double")), d.join("\n"));
  });
});

for (const [langue, attendus] of [["en", 65], ["es", 72]] as const) {
  describe(`les lots du dépôt — ${langue}`, () => {
    // Ce qui part en base, c'est ce qui est commité : un lot retouché à la main
    // qui casserait une règle doit se voir avant l'import, pas pendant.
    const dossier = join("lib", "corpus", "traductions", langue);
    const fichiers = readdirSync(dossier).filter((f) => /^lot-\d{3}\.json$/.test(f));

    it("existent", () => assert.ok(fichiers.length >= attendus, `${fichiers.length} lots`));

    for (const f of fichiers) {
      it(`${f} entre tel quel`, () => {
        assert.deepEqual(defautsDuLotTraduit(JSON.parse(readFileSync(join(dossier, f), "utf8"))), []);
      });
    }
  });
}

describe("l'écriture en base", () => {
  let contentDb: DrizzleDb;
  let cleanup: () => void;
  let ids: string[];
  before(async () => {
    ({ contentDb, cleanup } = await useTestDb());
    await seedThemes([{ slug: "cg-test", name: "Test", questions: 2 }]);
    ids = (await contentDb.all<{ id: string }>(sql`select id from quiz_question order by id`)).map((r) => r.id);
  });
  after(() => cleanup());

  const lire = () =>
    contentDb.all<{ question_id: string; question: string; statut: string; choice_notes: string | null; mnemonic: string | null }>(
      sql`select question_id, question, statut, choice_notes, mnemonic from question_traduction order by question_id`,
    );

  it("écrit une ligne par question et par langue, et laisse celles qui n'existent pas", async () => {
    const r = await ecrireLesTraductions(contentDb, lignesDuLot([bonne(ids[0]), bonne("inconnue")], "en", "lot-001"));
    assert.deepEqual(r, { ecrites: 1, orphelines: ["inconnue"] });
    const lignes = await lire();
    assert.equal(lignes.length, 1);
    assert.equal(lignes[0].question_id, ids[0]);
    assert.deepEqual(JSON.parse(lignes[0].choice_notes!), { Saturn: "Second largest." });
  });

  it("remplace la traduction déjà là quand on réimporte", async () => {
    await ecrireLesTraductions(
      contentDb,
      lignesDuLot([bonne(ids[0], { enonce: "Retouchée ?", statut: "a-adapter", raison: "fait douteux", astuce: null }), bonne(ids[1])], "en", "lot-002"),
    );
    const lignes = await lire();
    assert.equal(lignes.length, 2);
    const premiere = lignes.find((l) => l.question_id === ids[0])!;
    assert.equal(premiere.question, "Retouchée ?");
    assert.equal(premiere.statut, "a-adapter");
    assert.equal(premiere.mnemonic, null);
  });

  it("part avec la question française qu'on supprime", async () => {
    await contentDb.run(sql`delete from quiz_question where id = ${ids[1]}`);
    assert.deepEqual((await lire()).map((l) => l.question_id), [ids[0]]);
  });
});

describe("l'anglais écrit par le script d'application des astuces", () => {
  // `traductions:importer` relit les lots : un anglais écrit en base sans eux serait défait au prochain import.
  const q = (id: string): QuestionTraduite => ({ id, statut: "traduite", enonce: "Q?", reponse: "A", choix: ["A", "B"], notesParChoix: null, explication: "Old body.", astuce: "Old hint." });

  it("se reporte dans le lot de la question, champ par champ", () => {
    const lot = [q("a"), q("b")];
    assert.equal(reporterDansLeLot(lot, new Map([["b", { mnemonic: "New hint." }]])), true);
    assert.deepEqual(lot[1], { ...q("b"), astuce: "New hint." });
    assert.deepEqual(lot[0], q("a"));
  });

  it("efface l'astuce quand le français n'en a plus, et dit quand le lot ne change pas", () => {
    const lot = [q("a")];
    assert.equal(reporterDansLeLot(lot, new Map([["a", { mnemonic: null, explanation: "New body." }]])), true);
    assert.deepEqual(lot[0], { ...q("a"), astuce: null, explication: "New body." });
    assert.equal(reporterDansLeLot(lot, new Map([["z", { mnemonic: "x" }]])), false);
  });
});
