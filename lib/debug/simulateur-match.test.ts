import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { deroulerMatch } from "./simulateur-match";

describe("deroulerMatch — le simulateur de Playoffs suit le serveur", () => {
  it("s'arrête au premier verdict : un BO3 gagné 2-0 n'a pas de troisième manche", () => {
    const { jouees, verdict } = deroulerMatch(["moi", "moi", "adversaire"], 3);
    assert.equal(jouees.length, 2);
    assert.equal(verdict, "host");
  });

  it("montre un match en cours quand une manche reste à jouer", () => {
    const { jouees, verdict } = deroulerMatch(["moi", "non-jouee", "moi"], 3);
    assert.deepEqual(jouees, ["moi"]);
    assert.equal(verdict, null);
  });

  it("va au bout d'un match serré", () => {
    const { jouees, verdict } = deroulerMatch(["moi", "adversaire", "nul"], 3);
    assert.equal(jouees.length, 3);
    assert.equal(verdict, "draw");
  });
});
