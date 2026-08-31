import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CONFIDENCE_OPTIONS, CONFIDENCE_RANK } from "./confidence";

describe("CONFIDENCE_RANK", () => {
  it("suit le même ordre que CONFIDENCE_OPTIONS, de 0 à 4", () => {
    CONFIDENCE_OPTIONS.forEach((opt, i) => {
      assert.equal(CONFIDENCE_RANK[opt.value], i);
    });
  });
});
