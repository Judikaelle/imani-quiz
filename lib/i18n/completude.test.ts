import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { feuillesManquantes, feuillesOrphelines } from "./dictionnaire";
import { en } from "./en";
import { es } from "./es";

for (const [nom, t] of [["l'anglais", en], ["l'espagnol", es]] as const) {
  describe(`complétude de ${nom}`, () => {
    it("n'a aucune feuille orpheline", () => assert.deepEqual(feuillesOrphelines(t), []));
    // Une feuille absente s'affiche en français au milieu de l'écran.
    it("n'a aucune feuille manquante", () => assert.deepEqual(feuillesManquantes(t), []));
  });
}
