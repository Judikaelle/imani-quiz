import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAUTS_DE_LA_ROYALE, DEFAUTS_DU_MULTIJOUEUR, multijoueurDepuis, royaleDepuis } from "./derniers-reglages";

describe("les derniers réglages d'un salon", () => {
  it("reprennent ce qui a été gardé", () => {
    const lus = multijoueurDepuis({ format: 5, questions: 20, bots: 3, theme: "cg-histoire", themeMode: "manual", themes: ["cg-histoire"] });
    assert.deepEqual(
      [lus.format, lus.questions, lus.bots, lus.theme, lus.themeMode, lus.themes],
      [5, 20, 3, "cg-histoire", "manual", ["cg-histoire"]],
    );
    assert.equal(lus.temps, DEFAUTS_DU_MULTIJOUEUR.temps);
  });

  it("repartent des défauts sur ce qui est illisible", () => {
    // Un stockage d'une autre version du jeu, ou retouché à la main : le
    // salon s'ouvre quand même.
    assert.deepEqual(multijoueurDepuis(null), DEFAUTS_DU_MULTIJOUEUR);
    assert.deepEqual(multijoueurDepuis({ format: "BO3", questions: "dix", themeMode: "n'importe" }), DEFAUTS_DU_MULTIJOUEUR);
    assert.deepEqual(royaleDepuis({ vies: Number.NaN, theme: 42 }), DEFAUTS_DE_LA_ROYALE);
  });
});
