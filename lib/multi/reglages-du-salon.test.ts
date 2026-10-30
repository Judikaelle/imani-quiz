import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { cransAvec } from "./reglages-du-salon";

describe("les crans d'une tuile du salon", () => {
  it("allument la valeur actuelle même hors des crans, à sa place", () => {
    // Une partie du mode debug ou d'un parcours a trois questions : sans ce
    // cran, rien ne serait choisi.
    assert.deepEqual(cransAvec([5, 10, 15, 20], 3), [3, 5, 10, 15, 20]);
    assert.deepEqual(cransAvec([5, 10, 15, 20], 10), [5, 10, 15, 20]);
  });

  it("ajoutent au bout une valeur qui n'est pas un nombre", () => {
    assert.deepEqual(cransAvec<string | number>(["rapide", 3, 5], 7), ["rapide", 3, 5, 7]);
  });
});
