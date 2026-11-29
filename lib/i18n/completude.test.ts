import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { feuillesManquantes, feuillesOrphelines } from "./dictionnaire";
import { en } from "./en";

describe("complétude de l'anglais", () => {
  it("n'a aucune feuille orpheline", () => {
    assert.deepEqual(feuillesOrphelines(en), []);
  });

  // Non bloquant : pendant la traduction, le manque est le travail à faire.
  it("compte ce qui reste à traduire", () => {
    const manquantes = feuillesManquantes(en);
    console.log(`${manquantes.length} feuilles à traduire en anglais`);
  });
});
