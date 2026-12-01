import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pluriel } from "./pluriel";

describe("pluriel", () => {
  const formes = { one: "# point", other: "# points" };

  it("traite 0 comme un singulier en français seulement", () => {
    assert.equal(pluriel("fr", 0, formes), "0 point");
    assert.equal(pluriel("en", 0, formes), "0 points");
    assert.equal(pluriel("en", 1, formes), "1 point");
  });
});

describe("le coût d'une matière à la question, au pluriel de ce qui s'affiche", () => {
  // La valeur s'affiche à une décimale : « 1.0 points » en anglais, et
  // « 2,0 points » en français même quand la valeur brute est 1,96.
  it("en anglais, une décimale affichée demande le pluriel", async () => {
    const { dictionnaire } = await import("./dictionnaire");
    assert.match(dictionnaire("en").bilan.parMatiere.aLaQuestion("1.0", 1), /1\.0 points a question/);
  });

  it("en français, 1,0 reste au singulier, 2,0 passe au pluriel", async () => {
    const { dictionnaire } = await import("./dictionnaire");
    assert.match(dictionnaire("fr").bilan.parMatiere.aLaQuestion("1,0", 1), /1,0 point la question/);
    assert.match(dictionnaire("fr").bilan.parMatiere.aLaQuestion("2,0", 2), /2,0 points la question/);
  });
});
