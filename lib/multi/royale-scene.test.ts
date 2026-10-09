import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CADENCE_DU_BALAYAGE_MS, cadenceDuBalayage } from "@/lib/multi/royale";
import {
  ANNONCE_DEPART_MS,
  ANNONCE_MS,
  arriveeDuProjecteur,
  ecartDuSaut,
  gelDeSortie,
  instantDeResolution,
  poursuite,
  PROMOTION_MS,
  SALUT_MS,
  salut,
} from "./royale-scene";

describe("la poursuite", () => {
  const c = CADENCE_DU_BALAYAGE_MS;

  it("met le projecteur 170 ms à arriver au pas plein, et gèle une sortie 250 ms", () => {
    assert.equal(arriveeDuProjecteur(c), 170);
    assert.equal(gelDeSortie(c), 250);
    assert.equal(arriveeDuProjecteur(c) + gelDeSortie(c), c, "le gel tient dans le pas");
  });

  it("comprime le trajet et le gel quand le pas se comprime", () => {
    const pas = cadenceDuBalayage(50);
    assert.ok(arriveeDuProjecteur(pas) < pas);
    assert.ok(arriveeDuProjecteur(pas) + gelDeSortie(pas) <= pas);
  });

  it("éclaire une figure pendant tout son pas, et la résout quand la lumière l'atteint", () => {
    assert.deepEqual(poursuite(0, 12, c), { nuit: true, eclairee: 0, resolues: 0 });
    assert.deepEqual(poursuite(169, 12, c), { nuit: true, eclairee: 0, resolues: 0 });
    assert.deepEqual(poursuite(170, 12, c), { nuit: true, eclairee: 0, resolues: 1 });
    assert.deepEqual(poursuite(c, 12, c), { nuit: true, eclairee: 1, resolues: 1 });
    assert.deepEqual(poursuite(c + 170, 12, c), { nuit: true, eclairee: 1, resolues: 2 });
    assert.equal(instantDeResolution(1, c), c + 170);
  });

  it("attend, salle allumée, avant le départ du balayage", () => {
    assert.deepEqual(poursuite(-500, 12, c), { nuit: false, eclairee: null, resolues: 0 });
  });

  it("rallume la salle après le dernier pas, tout le monde résolu", () => {
    assert.deepEqual(poursuite(12 * c, 12, c), { nuit: false, eclairee: null, resolues: 12 });
    assert.deepEqual(poursuite(99_999, 12, c), { nuit: false, eclairee: null, resolues: 12 });
  });

  it("ne fait rien sans figure à balayer", () => {
    assert.deepEqual(poursuite(1_000, 0, c), { nuit: false, eclairee: null, resolues: 0 });
  });
});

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
