import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cransAvec, reglagesDeRoyale, reglagesDePartieRapide, reglagesDesPlayoffs } from "./reglages-du-salon";

describe("les réglages retouchés au salon", () => {
  it("allume la valeur actuelle même hors des crans", () => {
    // Une partie du mode debug ou d'un parcours a trois questions : sans ce
    // cran, rien ne serait choisi, et « Enregistrer » sans rien toucher
    // changerait une valeur que personne n'a choisie.
    assert.deepEqual(cransAvec([5, 10, 15, 20], 3), [3, 5, 10, 15, 20]);
    assert.deepEqual(cransAvec([5, 10, 15, 20], 10), [5, 10, 15, 20]);
  });

  it("chaque mode propose ce que ses puces affichent, avec des clés distinctes", () => {
    for (const champs of [
      reglagesDePartieRapide({ questions: 10, temps: 15 }),
      reglagesDeRoyale({ temps: 15, vies: 3 }),
      reglagesDesPlayoffs({ manches: 3, questions: 5, temps: 15 }),
    ]) {
      const cles = champs.map((c) => c.cle);
      assert.equal(new Set(cles).size, cles.length, `clés en double : ${cles.join(", ")}`);
      for (const c of champs) assert.ok(cransAvec(c.options, c.valeur).includes(c.valeur));
    }
    assert.deepEqual(
      reglagesDesPlayoffs({ manches: 5, questions: 5, temps: 15 }).map((c) => c.libelle?.(c.valeur) ?? String(c.valeur)),
      ["BO5", "5", "15 s"],
    );
  });
});
