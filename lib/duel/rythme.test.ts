import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { rythmeDuProjecteur } from "./rythme";

describe("le rythme d'un projecteur", () => {
  it("est celui de la partie, pas celui de l'appareil", () => {
    // C'est tout le correctif : deux écrans qui déroulent la même carte à
    // deux vitesses ne sont jamais sur le même temps, et celui qui donne la
    // cadence coupe l'autre.
    assert.equal(rythmeDuProjecteur("pose", "rapide"), "pose");
    assert.equal(rythmeDuProjecteur("rapide", "pose"), "rapide");
  });

  it("retombe sur l'appareil quand la partie n'en porte pas", () => {
    // Les duels d'avant la colonne, le banc d'essai, le mode debug.
    assert.equal(rythmeDuProjecteur(null, "pose"), "pose");
    assert.equal(rythmeDuProjecteur(undefined, "rapide"), "rapide");
  });

  it("ne se laisse pas imposer une valeur inconnue", () => {
    // La valeur vient de la base, donc d'une écriture qu'on ne contrôle pas
    // entièrement — knowledge-base écrit dans cette même table.
    assert.equal(rythmeDuProjecteur("turbo", "normal"), "normal");
    assert.equal(rythmeDuProjecteur("", "pose"), "pose");
  });
});
