import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dictionnaire, dictionnaireAvec, feuillesManquantes, feuillesOrphelines, fusionner } from "./dictionnaire";
import { en } from "./en";
import { fr } from "./fr";

describe("dictionnaire", () => {
  it("rend la langue demandée", () => {
    assert.equal(dictionnaire("en").langue.titre, "Language");
    assert.equal(dictionnaire("fr").langue.titre, "Langue");
  });

  it("rend le français pour une feuille absente", () => {
    assert.equal(fusionner(fr, { langue: {} }).langue.titre, "Langue");
  });

  it("rend le français pour une langue sans traduction inscrite", () => {
    assert.equal(dictionnaireAvec("en", {}), fr);
    assert.equal(dictionnaireAvec("en", { en: { langue: { titre: "Language" } } }).langue.titre, "Language");
  });

  it("repère les feuilles manquantes et orphelines", () => {
    assert.deepEqual(feuillesOrphelines({ langue: { inexistante: "x" } } as never), ["langue.inexistante"]);
    assert.ok(feuillesManquantes({}).includes("langue.titre"));
    assert.deepEqual(feuillesOrphelines(en), []);
  });
});
