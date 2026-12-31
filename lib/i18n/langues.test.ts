import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { choisirLangue, NOMS_DES_LANGUES } from "./langues";

describe("choisirLangue", () => {
  it("le cookie l'emporte, et un cookie inconnu est ignoré", () => {
    assert.equal(choisirLangue("en", "fr-FR"), "en");
    assert.equal(choisirLangue("de", "fr-FR"), "fr");
    assert.equal(choisirLangue("<script>", null), "en");
  });

  it("suit Accept-Language par poids", () => {
    assert.equal(choisirLangue(undefined, "fr-FR,fr;q=0.9"), "fr");
    assert.equal(choisirLangue(undefined, "en-US,en;q=0.9"), "en");
    assert.equal(choisirLangue(undefined, "fr;q=0.3, en;q=0.8"), "en");
    assert.equal(choisirLangue(undefined, "es-MX,es;q=0.9,en;q=0.8"), "es");
  });

  it("se replie sur l'anglais quand rien de connu n'est proposé", () => {
    assert.equal(choisirLangue(undefined, "de-DE,de;q=0.9"), "en");
    assert.equal(choisirLangue(undefined, "*"), "en");
    assert.equal(choisirLangue(undefined, null), "en");
  });

  it("nomme chaque langue dans la sienne", () => {
    assert.equal(NOMS_DES_LANGUES.fr, "Français");
    assert.equal(NOMS_DES_LANGUES.en, "English");
  });
});
