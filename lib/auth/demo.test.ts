import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { aUnHistorique } from "./demo";

describe("aUnHistorique", () => {
  it("masque l'Historique aux invités, et le laisse aux comptes", () => {
    assert.equal(aUnHistorique("demo:Léa|a1b2c3"), false);
    assert.equal(aUnHistorique(null), false);
    assert.equal(aUnHistorique("pierre"), true);
  });
});
