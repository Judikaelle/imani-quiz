import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { questionsJoueesDans, selectionner, type TablesDeHyphe } from "./import";

/**
 * Une sauvegarde de Hyphe en miniature : deux thèmes de culture générale, un
 * thème de la base de connaissance, et les cas qui comptent.
 */
const T: TablesDeHyphe = {
  entity_type: [
    { id: "t-hist", slug: "cg-histoire", name: "Histoire" },
    { id: "t-sci", slug: "cg-sciences", name: "Sciences" },
    { id: "t-perso", slug: "concept", name: "Concept" },
  ],
  document: [
    { id: "d-hist", title: "Histoire", slug: "histoire", content_json: '{"type":"doc"}', content_text: "Un long article." },
    { id: "d-sci", title: "Sciences", slug: "sciences", content_json: '{"type":"doc"}', content_text: "Un autre." },
    // Une fiche de culture générale rangée AUSSI dans la base de connaissance.
    { id: "d-mixte", title: "Mixte", slug: "mixte", content_json: '{"type":"doc"}', content_text: "Mixte." },
    // Une fiche de la base de connaissance seule : les notes de Pierre.
    { id: "d-perso", title: "Contrat social", slug: "contrat-social", content_json: '{"type":"doc"}', content_text: "Des notes personnelles." },
    // Une fiche de culture générale sans aucune question.
    { id: "d-vide", title: "Vide", slug: "vide", content_json: '{"type":"doc"}', content_text: "" },
  ],
  document_type: [
    { document_id: "d-hist", type_id: "t-hist" },
    { document_id: "d-sci", type_id: "t-sci" },
    { document_id: "d-mixte", type_id: "t-hist" },
    { document_id: "d-mixte", type_id: "t-perso" },
    { document_id: "d-perso", type_id: "t-perso" },
    { document_id: "d-vide", type_id: "t-sci" },
  ],
  quiz_question: [
    { id: "q1", document_id: "d-hist", question: "Q1 ?", answer: "a" },
    { id: "q2", document_id: "d-sci", question: "Q2 ?", answer: "b" },
    { id: "q3", document_id: "d-mixte", question: "Q3 ?", answer: "c" },
    { id: "q-perso", document_id: "d-perso", question: "Perso ?", answer: "d" },
    { id: "q-perso-jamais-jouee", document_id: "d-perso", question: "Perso 2 ?", answer: "e" },
  ],
};

const ids = (lignes: { id?: unknown }[]) => lignes.map((l) => l.id).sort();

describe("ce qui part vers la base de questions", () => {
  it("emporte la culture générale, et laisse la base de connaissance", () => {
    const s = selectionner(T);
    assert.deepEqual(ids(s.questions), ["q1", "q2", "q3"]);
    assert.deepEqual(ids(s.themes), ["t-hist", "t-sci"]);
  });

  it("garde les identifiants tels quels", () => {
    // La base de jeu les retient dans une dizaine de colonnes : un identifiant
    // changé, et l'historique perd ses questions.
    const s = selectionner(T);
    assert.ok(s.questions.every((q) => T.quiz_question.some((o) => o.id === q.id && o.document_id === q.document_id)));
  });

  it("ne garde d'une fiche mixte que ses thèmes de culture générale", () => {
    // 303 questions sont dans ce cas. Leur fiche porte aussi un thème de la
    // base de connaissance, qui ne doit pas entrer dans la base de questions.
    const s = selectionner(T);
    const liaisons = s.liaisons.filter((l) => l.document_id === "d-mixte").map((l) => l.type_id);
    assert.deepEqual(liaisons, ["t-hist"]);
  });

  it("n'emporte pas la liaison d'une fiche qui ne part pas", () => {
    // Trouvé à l'essai sur la sauvegarde du 16 novembre 2026 : une fiche de
    // culture générale sans aucune question ne partait pas, mais sa liaison à
    // un thème si — et la clé étrangère a refusé l'import.
    const s = selectionner(T);
    const fiches = new Set(s.documents.map((d) => d.id));
    assert.deepEqual(s.liaisons.filter((l) => !fiches.has(l.document_id)), []);
  });

  it("vide le contenu des fiches : seul leur titre sert", () => {
    // Tricky Quiz n'affiche que le titre, comme sujet de la question. Les
    // articles restent chez Hyphe.
    const fiche = selectionner(T).documents.find((d) => d.id === "d-hist");
    assert.equal(fiche?.title, "Histoire");
    assert.equal(fiche?.content_text, "");
    assert.doesNotMatch(String(fiche?.content_json), /doc/);
  });
});

describe("une question de la base de connaissance déjà jouée", () => {
  const s = selectionner(T, new Set(["q-perso"]));

  it("part aussi, pour que l'historique ne la perde pas", () => {
    assert.ok(s.questions.some((q) => q.id === "q-perso"));
    assert.deepEqual(s.horsCulture, ["q-perso"]);
  });

  it("part sans aucun thème, donc ne peut plus jamais être tirée", () => {
    // Le tirage ne prend que ce qui porte un thème `cg-*`, même sous « Toutes
    // les matières » (matchesTheme, `theme ?? "culture-generale"`). Une
    // question sans thème ne correspond à aucun filtre.
    assert.equal(s.liaisons.filter((l) => l.document_id === "d-perso").length, 0);
    assert.ok(!s.themes.some((t) => t.id === "t-perso"));
  });

  it("n'emporte de sa fiche que le titre — jamais les notes", () => {
    const fiche = s.documents.find((d) => d.id === "d-perso");
    assert.equal(fiche?.title, "Contrat social");
    assert.equal(fiche?.content_text, "");
  });

  it("n'emporte pas les autres questions de la même fiche", () => {
    assert.ok(!s.questions.some((q) => q.id === "q-perso-jamais-jouee"));
  });
});

describe("les questions jouées, lues dans une sauvegarde de la base de jeu", () => {
  it("ne retient que les identifiants du corpus", () => {
    const dump = `INSERT INTO partie_reponse VALUES(1,'q1-pas-un-uuid');
INSERT INTO partie_reponse VALUES(2,'0f5e1b62-1111-4c4c-8d8d-0123456789ab');
INSERT INTO partie VALUES('aaaaaaaa-2222-4c4c-8d8d-0123456789ab');`;
    const connus = new Set(["0f5e1b62-1111-4c4c-8d8d-0123456789ab"]);
    assert.deepEqual([...questionsJoueesDans(dump, connus)], ["0f5e1b62-1111-4c4c-8d8d-0123456789ab"]);
  });
});
