import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { matiereDe } from "@/lib/duel/bilan";

describe("la matière d'une partie, pour le bilan", () => {
  it("prend la matière quand il n'y en a qu'une", () => {
    assert.equal(matiereDe("cg-histoire"), "cg-histoire");
  });

  it("range les parties sans thème sous la culture générale", () => {
    assert.equal(matiereDe(null), "culture-generale");
    assert.equal(matiereDe(""), "culture-generale");
  });

  it("ne répartit pas une partie multi-matières entre ses matières", () => {
    // On ne sait pas de quelle matière venait chaque question : les compter
    // partout gonflerait chaque ligne d'un bilan qui prétend les comparer.
    assert.equal(matiereDe("cg-histoire,cg-sciences"), "plusieurs");
  });
});
