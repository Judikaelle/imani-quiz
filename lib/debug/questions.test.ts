import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { chercherQuestions, nombreDePages, PAR_PAGE } from "./questions";

let cleanup: () => void;

before(async () => {
  ({ cleanup } = await useTestDb());
  await seedThemes([
    { slug: "cg-histoire", name: "Histoire", questions: 3, mnemonic: "Un crochet." },
    { slug: "cg-sciences", name: "Sciences", questions: 2 },
  ]);
});

after(() => cleanup());

describe("la fouille du corpus", () => {
  it("rend tout par défaut", async () => {
    const { total, questions } = await chercherQuestions("toutes", null, null, 1);
    assert.equal(total, 5);
    assert.equal(questions.length, 5);
  });

  it("filtre par thème sans dédoubler", async () => {
    // Une question porte plusieurs thèmes : joindre plutôt que d'interroger
    // l'existence la ferait apparaître deux fois, dans la liste comme dans le
    // compte.
    const { total, questions } = await chercherQuestions("toutes", "cg-histoire", null, 1);
    assert.equal(total, 3);
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  });

  it("cherche dans l'énoncé et dans la réponse", async () => {
    const parEnonce = await chercherQuestions("toutes", null, "Sciences", 1);
    assert.equal(parEnonce.total, 2);
    const parReponse = await chercherQuestions("toutes", null, "A", 1);
    assert.ok(parReponse.total >= 5, "la réponse « A » est partagée par tout le corpus semé");
  });

  it("isole les vérifiées auxquelles il manque une astuce", async () => {
    // Rien n'est vérifié dans le corpus semé : le filtre ne doit rien inventer.
    const { total } = await chercherQuestions("sans-astuce", null, null, 1);
    assert.equal(total, 0);
  });

  it("pagine sans perdre ni répéter", async () => {
    const { questions } = await chercherQuestions("toutes", null, null, 1);
    const seconde = await chercherQuestions("toutes", null, null, 2);
    // Cinq questions tiennent sur une page : la seconde est vide, et surtout
    // ne recommence pas la première.
    assert.ok(PAR_PAGE >= 5);
    assert.deepEqual(seconde.questions, []);
    assert.equal(new Set(questions.map((q) => q.id)).size, 5);
  });

  it("compte au moins une page, même sans résultat", () => {
    assert.equal(nombreDePages(0), 1);
    assert.equal(nombreDePages(PAR_PAGE), 1);
    assert.equal(nombreDePages(PAR_PAGE + 1), 2);
  });
});
