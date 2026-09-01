import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { serieALaQuestion } from "@/lib/duel/serie";

describe("la série en cours", () => {
  const c = [true, true, false, true, true, true];

  it("compte les bonnes réponses d'affilée jusqu'à la question demandée", () => {
    assert.equal(serieALaQuestion(c, 5), 3);
    assert.equal(serieALaQuestion(c, 1), 2);
  });

  it("s'arrête net sur une erreur", () => {
    assert.equal(serieALaQuestion(c, 2), 0);
  });

  it("vaut zéro avant la première question", () => {
    // Le macaron doit pouvoir demander « la série d'avant » sur la première
    // carte sans qu'on ait à traiter le cas à part.
    assert.equal(serieALaQuestion(c, -1), 0);
  });

  it("traite une question sans réponse comme une rupture", () => {
    assert.equal(serieALaQuestion([true, null, true], 2), 1);
    assert.equal(serieALaQuestion([true, null, true], 1), 0);
  });

  it("ne dépasse pas la liste", () => {
    assert.equal(serieALaQuestion(c, 99), 3);
  });
});
