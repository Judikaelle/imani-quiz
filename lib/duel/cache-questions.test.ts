import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DUREE_CACHE_MS, mettreEnCache, questionsEnCache, viderCacheQuestions } from "@/lib/duel/cache-questions";
import type { SessionQuestion } from "@/lib/quiz/queries";

const q = (id: string) =>
  ({ id, mode: "qcm", question: `${id} ?`, choices: ["A"], answer: "A" }) as unknown as SessionQuestion;

describe("le cache des questions", () => {
  it("rend ce qu'on lui a donné", () => {
    viderCacheQuestions();
    mettreEnCache([q("a"), q("b")], "fr", 1_000);
    const trouvees = questionsEnCache(["a", "b"], "fr", 1_500);
    assert.deepEqual([...trouvees.keys()], ["a", "b"]);
  });

  it("ne rend rien pour ce qu'il n'a pas", () => {
    viderCacheQuestions();
    mettreEnCache([q("a")], "fr", 1_000);
    assert.equal(questionsEnCache(["z"], "fr", 1_500).size, 0);
  });

  it("oublie passé la durée de vie — une correction chez Hyphe doit finir par arriver", () => {
    viderCacheQuestions();
    mettreEnCache([q("a")], "fr", 1_000);
    assert.equal(questionsEnCache(["a"], "fr", 1_000 + DUREE_CACHE_MS - 1).size, 1);
    assert.equal(questionsEnCache(["a"], "fr", 1_000 + DUREE_CACHE_MS).size, 0);
  });

  it("remplace une entrée par la plus récente", () => {
    viderCacheQuestions();
    const vieille = q("a");
    mettreEnCache([vieille], "fr", 1_000);
    const neuve = { ...q("a"), question: "corrigée ?" } as SessionQuestion;
    mettreEnCache([neuve], "fr", 2_000);
    assert.equal(questionsEnCache(["a"], "fr", 2_500).get("a")?.question, "corrigée ?");
  });

  it("se vide sur demande", () => {
    mettreEnCache([q("a")], "fr", 1_000);
    viderCacheQuestions();
    assert.equal(questionsEnCache(["a"], "fr", 1_100).size, 0);
  });
});
