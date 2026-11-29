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
