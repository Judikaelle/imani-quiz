import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHANGELOG, KIND_LABEL, KIND_TONE } from "./changelog";

describe("le journal des nouveautés", () => {
  it("n'est pas vide", () => {
    assert.ok(CHANGELOG.length > 0);
  });

  it("porte des dates ISO valides", () => {
    for (const r of CHANGELOG) {
      assert.match(r.date, /^\d{4}-\d{2}-\d{2}$/, `date mal formée : ${r.date}`);
      assert.ok(!Number.isNaN(Date.parse(`${r.date}T12:00:00Z`)), `date impossible : ${r.date}`);
    }
  });

  it("va de la plus récente à la plus ancienne", () => {
    // L'affichage ne trie pas : il rend le tableau tel quel, et une entrée
    // ajoutée à la fin passerait donc inaperçue en bas de page.
    const dates = CHANGELOG.map((r) => r.date);
    assert.deepEqual([...dates].sort().reverse(), dates, "les livraisons ne sont pas dans l'ordre");
  });

  it("n'a ni date ni titre en double", () => {
    assert.equal(new Set(CHANGELOG.map((r) => r.date)).size, CHANGELOG.length, "deux livraisons le même jour");
    assert.equal(new Set(CHANGELOG.map((r) => r.title)).size, CHANGELOG.length, "deux titres identiques");
  });

  it("ne contient que des natures connues, et rien de vide", () => {
    for (const r of CHANGELOG) {
      assert.ok(r.title.trim().length > 0, `livraison sans titre : ${r.date}`);
      assert.ok(r.entries.length > 0, `livraison sans entrée : ${r.date}`);
      for (const e of r.entries) {
        assert.ok(e.kind in KIND_LABEL, `nature inconnue : ${e.kind}`);
        assert.ok(e.kind in KIND_TONE, `nature sans couleur : ${e.kind}`);
        assert.ok(e.text.trim().length > 12, `entrée trop courte pour dire quelque chose : « ${e.text} »`);
      }
    }
  });

  it("n'énumère pas deux fois le même changement", () => {
    const tous = CHANGELOG.flatMap((r) => r.entries.map((e) => e.text));
    assert.equal(new Set(tous).size, tous.length, "un changement figure en double");
  });
});
