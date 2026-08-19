import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CONFIDENCE_MULTIPLIER, CONFIDENCE_OPTIONS, CONFIDENCE_RANK } from "./confidence";

describe("CONFIDENCE_RANK", () => {
  it("suit le même ordre que CONFIDENCE_OPTIONS, de 0 à 4", () => {
    CONFIDENCE_OPTIONS.forEach((opt, i) => {
      assert.equal(CONFIDENCE_RANK[opt.value], i);
    });
  });
});

describe("CONFIDENCE_MULTIPLIER", () => {
  it("a une valeur numérique pour chaque niveau de confiance", () => {
    for (const opt of CONFIDENCE_OPTIONS) assert.equal(typeof CONFIDENCE_MULTIPLIER[opt.value], "number");
  });

  it("croît avec le rang — s'avancer davantage doit toujours payer plus, jamais moins", () => {
    const sorted = [...CONFIDENCE_OPTIONS].sort((a, b) => CONFIDENCE_RANK[a.value] - CONFIDENCE_RANK[b.value]);
    for (let i = 1; i < sorted.length; i++) {
      assert.ok(
        CONFIDENCE_MULTIPLIER[sorted[i].value] > CONFIDENCE_MULTIPLIER[sorted[i - 1].value],
        `${sorted[i].value} ne rapporte pas plus que ${sorted[i - 1].value}`,
      );
    }
  });
});
