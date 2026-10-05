import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { LOTS, lotDemande } from "./lots";
import { chercherQuestions, nombreDePages, PAR_PAGE } from "./questions";

let cleanup: () => void;
let contentDb: DrizzleDb;

before(async () => {
  ({ cleanup, contentDb } = await useTestDb());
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

  it("retrouve une question par son identifiant entier", async () => {
    // C'est ce que porte une fiche de signalement : le lien qui mène à la
    // retouche cherche la question par là.
    const { total, questions } = await chercherQuestions("toutes", null, "cg-sciences-q1", 1);
    assert.equal(total, 1);
    assert.equal(questions[0].id, "cg-sciences-q1");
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

  it("filtre par niveau, et isole les questions qui n'en ont pas", async () => {
    await contentDb.update(quizQuestion).set({ difficulty: "expert" }).where(eq(quizQuestion.id, "cg-histoire-q0")).run();
    const difficiles = await chercherQuestions("toutes", null, null, 1, { niveau: "expert" });
    assert.deepEqual(
      difficiles.questions.map((q) => [q.id, q.difficulty]),
      [["cg-histoire-q0", "expert"]],
    );
    const sansNiveau = await chercherQuestions("toutes", null, null, 1, { niveau: "sans" });
    assert.equal(sansNiveau.total, 4);
  });

  it("se restreint aux questions d'un lot, même quand certaines manquent", async () => {
    // Un lot porte des identifiants de la base de Hyphe : une question retirée
    // depuis ne doit ni faire échouer la fouille, ni compter.
    const { total, questions } = await chercherQuestions("toutes", null, null, 1, {
      ids: ["cg-sciences-q1", "cg-histoire-q2", "retiree-depuis"],
    });
    assert.equal(total, 2);
    assert.deepEqual(questions.map((q) => q.id).sort(), ["cg-histoire-q2", "cg-sciences-q1"]);
  });
});

describe("les lots de vérification", () => {
  it("portent chacun des questions distinctes", () => {
    for (const lot of LOTS) assert.equal(new Set(lot.questions).size, lot.questions.length, lot.id);
    assert.equal(lotDemande("lot-1")?.questions.length, 50);
    assert.equal(lotDemande("lot-inconnu"), null);
  });
});
