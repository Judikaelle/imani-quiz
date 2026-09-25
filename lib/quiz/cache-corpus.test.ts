import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { corpusEnCache, DUREE_CACHE_CORPUS_MS, mettreLeCorpusEnCache, viderLeCorpus } from "./cache-corpus";
import { collectQuestionIdsWithTypes } from "./queries";

let cleanup: () => void;
const THEME = "cg-silex";

before(async () => {
  ({ cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Silex", questions: 4 }]);
});
after(() => cleanup());

describe("le corpus en cache", () => {
  it("ne rend rien tant qu'on n'y a rien mis", () => {
    viderLeCorpus();
    assert.equal(corpusEnCache(), null);
  });

  it("rend ce qu'on vient d'y poser", () => {
    viderLeCorpus();
    const corpus = [{ id: "q1", mode: "qcm" as const, types: new Set(["cg-silex"]) }];
    mettreLeCorpusEnCache(corpus, 1_000);
    assert.deepEqual(corpusEnCache(1_500), corpus);
  });

  it("l'oublie passé sa durée de vie — une correction chez Hyphe doit arriver", () => {
    viderLeCorpus();
    mettreLeCorpusEnCache([], 1_000);
    assert.notEqual(corpusEnCache(1_000 + DUREE_CACHE_CORPUS_MS - 1), null);
    assert.equal(corpusEnCache(1_000 + DUREE_CACHE_CORPUS_MS), null);
  });
});

describe("le corpus ne se relit pas à chaque tirage", () => {
  it("sert la même liste sans retourner en base", async () => {
    // Cinquante arbitres sur une charnière, c'est cinquante fois trois mille
    // cinq cents lignes en un instant. Le cache() de React ne porte QUE dans
    // une requête HTTP, et chacun de ces cinquante est la sienne.
    viderLeCorpus();
    const premier = await collectQuestionIdsWithTypes(getDb());
    assert.equal(premier.length, 4);

    await getDb()
      .insert(quizQuestion)
      .values({ id: "intruse", documentId: `doc-${THEME}`, mode: "qcm", question: "Ajoutée après coup ?", choices: ["A", "B"], answer: "A" })
      .run();

    const second = await collectQuestionIdsWithTypes(getDb());
    assert.equal(second.length, 4, "le corpus a été relu alors qu'il venait de l'être");

    viderLeCorpus();
    const troisieme = await collectQuestionIdsWithTypes(getDb());
    assert.equal(troisieme.length, 5, "le cache vidé n'a pas rendu la main à la base");

    await getDb().delete(quizQuestion).where(eq(quizQuestion.id, "intruse")).run();
    viderLeCorpus();
  });
});
