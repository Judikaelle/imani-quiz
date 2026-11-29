import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ECRANS_TRADUITS } from "./ecrans-traduits";
import { fuitesDeTexte } from "./fuite";

const RACINE = join(import.meta.dirname, "..", "..");

describe("fuites de texte français", () => {
  // Le témoin : sans lui, une détection cassée laisserait la liste vide « verte ».
  it("signale un nœud de texte en dur", () => {
    assert.equal(fuitesDeTexte("<p>Jouer</p>").length, 1);
  });

  it("signale un attribut lisible en chaîne littérale", () => {
    assert.equal(fuitesDeTexte('<Bouton aria-label="Quitter" />').length, 1);
  });

  it("laisse passer un texte qui vient du dictionnaire et un commentaire", () => {
    assert.deepEqual(fuitesDeTexte("<p>{t.menu.jouer}</p>\n{/* <p>Jouer</p> */}\n// <b>Jouer</b>"), []);
  });

  for (const fichier of ECRANS_TRADUITS) {
    it(`${fichier} n'a plus de texte en dur`, () => {
      assert.deepEqual(fuitesDeTexte(readFileSync(join(RACINE, fichier), "utf8")), []);
    });
  }
});
