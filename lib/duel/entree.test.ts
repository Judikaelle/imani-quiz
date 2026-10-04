import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { codeNormalise } from "@/lib/duel/entree";

describe("le code tel qu'on le tape", () => {
  it("tolère la casse et les espaces", () => {
    assert.equal(codeNormalise("  ab12c "), "AB12C");
    assert.equal(codeNormalise("AB12C"), "AB12C");
  });
});
