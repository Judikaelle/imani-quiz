import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ALLURES, allureDe } from "@/lib/duel/allure";

describe("les allures de la course", () => {
  it("donne toujours la même allure à la même graine", () => {
    // Le projecteur tourne sur deux écrans et se rejoue : un tirage au hasard
    // donnerait deux courses différentes aux deux joueurs, et une autre à
    // chaque retour en arrière.
    assert.equal(allureDe("q42|a"), allureDe("q42|a"));
  });

  it("sépare les deux couloirs d'une même question", () => {
    // Pas une garantie sur chaque graine : il n'y a que cinq allures, et deux
    // couloirs peuvent tirer la même. Mais elles ne peuvent pas être liées par
    // construction, sinon toutes les courses seraient symétriques.
    const paires = ["q1", "q2", "q3", "q4", "q5", "q6"].map((q) => [allureDe(`${q}|a`), allureDe(`${q}|b`)]);
    assert.ok(
      paires.some(([a, b]) => a !== b),
      "les deux couloirs tirent toujours la même allure",
    );
  });

  it("ne sort jamais des allures connues", () => {
    const connues = new Set<string>(ALLURES);
    for (let i = 0; i < 200; i++) assert.ok(connues.has(allureDe(`graine-${i}`)), `graine-${i}`);
  });

  it("les emploie toutes, plutôt que d'en privilégier une", () => {
    const vues = new Set(Array.from({ length: 300 }, (_, i) => allureDe(`q${i}`)));
    assert.equal(vues.size, ALLURES.length, "une allure n'est jamais tirée");
  });
});
