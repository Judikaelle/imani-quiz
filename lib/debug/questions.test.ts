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
    // Un type de fiche de Hyphe, que le jeu ne tire jamais : la fouille du
    // debug ne doit pas le voir.
    { slug: "concept", name: "Concept", questions: 2 },
  ]);
});

after(() => cleanup());

describe("la fouille du corpus", () => {
  it("rend toute la culture générale par défaut, et elle seule", async () => {
    // Le jeu ne tire que les types cg-* : les questions des fiches de Hyphe
    // gonflaient les chiffres et prêtaient au debug des thèmes qu'aucune
    // partie ne joue (« concept », « mot-anglais »…).
    const { total, questions } = await chercherQuestions("toutes", null, null, 1);
    assert.equal(total, 5);
    assert.equal(questions.length, 5);
    assert.ok(questions.every((q) => !q.id.startsWith("concept")));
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
    // Toutes celles qui en ont un, d'un seul filtre plutôt que trois.
    await contentDb.update(quizQuestion).set({ difficulty: "facile" }).where(eq(quizQuestion.id, "cg-sciences-q0")).run();
    const avecNiveau = await chercherQuestions("toutes", null, null, 1, { niveau: "avec" });
    assert.deepEqual(avecNiveau.questions.map((q) => q.id).sort(), ["cg-histoire-q0", "cg-sciences-q0"]);
  });

  it("dit d'où vient une vérification : une main, un lot, Wikidata, ou une autre passe", async () => {
    const verifier = (id: string, note: string) =>
      contentDb.update(quizQuestion).set({ factCheck: "verified", factCheckNote: note }).where(eq(quizQuestion.id, id)).run();
    await verifier("cg-histoire-q1", "Générée depuis l'entité Wikidata Q408, dont la réponse est lue directement.\nSource : https://www.wikidata.org/wiki/Q408");
    await verifier("cg-histoire-q2", "Confirmée sur l'article.\nSource : https://fr.wikipedia.org/wiki/Canberra");
    await verifier("cg-sciences-q1", "Confirmée par la NASA.\nSource : https://science.nasa.gov/");
    await verifier("cg-sciences-q0", "Vérifiée à la main par Pierre, le 10 octobre 2026, dans Debug › Corpus.");
    const lots = ["cg-histoire-q2"];
    const ids = async (origine: "main" | "lots" | "wikidata" | "autre") =>
      (await chercherQuestions("toutes", null, null, 1, { origine, lotsConnus: lots })).questions.map((q) => q.id).sort();

    assert.deepEqual(await ids("main"), ["cg-sciences-q0"]);
    assert.deepEqual(await ids("wikidata"), ["cg-histoire-q1"]);
    assert.deepEqual(await ids("lots"), ["cg-histoire-q2"]);
    // Ni une main, ni Wikidata, ni un lot, et jamais une question encore à vérifier.
    assert.deepEqual(await ids("autre"), ["cg-sciences-q1"]);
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

  it("se restreint aux questions restées pas sûres, et les croise avec un lot", async () => {
    // Les doutes portent eux aussi des identifiants de Hyphe. Avec un lot, ne
    // restent que ses questions pas sûres ; une liste vide ne rend rien,
    // plutôt que tout le corpus.
    const pasSures = await chercherQuestions("toutes", null, null, 1, { doutes: ["cg-histoire-q0", "cg-sciences-q0"] });
    assert.deepEqual(pasSures.questions.map((q) => q.id).sort(), ["cg-histoire-q0", "cg-sciences-q0"]);
    const croisees = await chercherQuestions("toutes", null, null, 1, {
      ids: ["cg-histoire-q0", "cg-histoire-q1"],
      doutes: ["cg-histoire-q0", "cg-sciences-q0"],
    });
    assert.deepEqual(
      croisees.questions.map((q) => q.id),
      ["cg-histoire-q0"],
    );
    assert.equal((await chercherQuestions("toutes", null, null, 1, { doutes: [] })).total, 0);
  });

  it("se restreint aux questions qui ont un dessin, et les croise avec le reste", async () => {
    const dessinees = await chercherQuestions("toutes", null, null, 1, { dessinees: ["cg-histoire-q1", "cg-sciences-q1"] });
    assert.deepEqual(dessinees.questions.map((q) => q.id).sort(), ["cg-histoire-q1", "cg-sciences-q1"]);
    const croisees = await chercherQuestions("toutes", null, null, 1, {
      doutes: ["cg-histoire-q0", "cg-histoire-q1"],
      dessinees: ["cg-histoire-q1", "cg-sciences-q1"],
    });
    assert.deepEqual(croisees.questions.map((q) => q.id), ["cg-histoire-q1"]);
    assert.equal((await chercherQuestions("toutes", null, null, 1, { dessinees: [] })).total, 0);
  });
});

describe("les lots de vérification", () => {
  it("portent chacun des questions distinctes", () => {
    for (const lot of LOTS) assert.equal(new Set(lot.questions).size, lot.questions.length, lot.id);
    assert.equal(lotDemande("lot-1")?.questions.length, 50);
    assert.equal(lotDemande("lot-2")?.questions.length, 50);
    assert.equal(lotDemande("lot-3")?.questions.length, 50);
    assert.equal(lotDemande("lot-4")?.questions.length, 50);
    assert.equal(lotDemande("lot-5")?.questions.length, 50);
    assert.equal(lotDemande("lot-6")?.questions.length, 50);
    assert.equal(lotDemande("lot-7")?.questions.length, 50);
    assert.equal(lotDemande("lot-8")?.questions.length, 50);
    assert.equal(lotDemande("lot-9")?.questions.length, 50);
    assert.equal(lotDemande("lot-10")?.questions.length, 50);
    assert.equal(lotDemande("lot-11")?.questions.length, 50);
    assert.equal(lotDemande("lot-12")?.questions.length, 50);
    assert.equal(lotDemande("lot-13")?.questions.length, 50);
    assert.equal(lotDemande("lot-14")?.questions.length, 50);
    assert.equal(lotDemande("lot-15")?.questions.length, 50);
    assert.equal(lotDemande("lot-16")?.questions.length, 50);
    assert.equal(lotDemande("lot-17")?.questions.length, 50);
    assert.equal(lotDemande("lot-18")?.questions.length, 50);
    assert.equal(lotDemande("lot-19")?.questions.length, 50);
    assert.equal(lotDemande("lot-20")?.questions.length, 50);
    assert.equal(lotDemande("lot-21")?.questions.length, 50);
    assert.equal(lotDemande("lot-22")?.questions.length, 50);
    assert.equal(lotDemande("lot-23")?.questions.length, 50);
    assert.equal(lotDemande("lot-inconnu"), null);
  });

  it("ne reprennent jamais une question d'un lot précédent", () => {
    // Un lot ne se modifie plus une fois écrit, et la fiche affiche le premier
    // lot qui contient la question : une question recopiée dans le suivant y
    // serait relue pour rien, et sa fiche n'en dirait rien.
    const toutes = LOTS.flatMap((l) => l.questions);
    assert.equal(new Set(toutes).size, toutes.length);
  });
});
