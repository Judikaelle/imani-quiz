import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ANNONCE_DEPART_MS,
  ANNONCE_MS,
  ecartDuSaut,
  PROMOTION_MS,
  SALUT_MS,
  salut,
} from "./royale-scene";

describe("le salut des survivantes", () => {
  it("ne commence qu'après le dernier pas", () => {
    assert.deepEqual(salut(-1, 9), { cascade: false, annonce: "absente", promue: false });
  });

  it("fait sauter les survivantes en cascade, puis annonce le compte, puis le range", () => {
    assert.equal(salut(200, 9).cascade, true);
    assert.equal(salut(ANNONCE_MS - 1, 9).annonce, "absente");
    assert.equal(salut(ANNONCE_MS, 9).annonce, "au-centre");
    assert.equal(salut(ANNONCE_DEPART_MS, 9).annonce, "au-rangement");
    assert.equal(salut(ANNONCE_DEPART_MS + 480, 9).annonce, "absente");
  });

  it("promeut les figures après l'annonce, et finit dans SALUT_MS", () => {
    assert.equal(salut(PROMOTION_MS - 1, 9).promue, false);
    assert.equal(salut(PROMOTION_MS, 9).promue, true);
    assert.ok(PROMOTION_MS + 550 <= SALUT_MS, "la promotion déborde du salut");
  });

  it("tient la cascade en six cents millisecondes, même à cinquante", () => {
    assert.equal(ecartDuSaut(9), 60);
    assert.ok(49 * ecartDuSaut(50) <= 600);
    assert.equal(salut(150 + 49 * ecartDuSaut(50) + 620, 50).cascade, false);
  });
});
