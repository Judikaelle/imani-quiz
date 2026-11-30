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

  const A_SIGNALER = [
    "<p>Jouer {n} fois</p>",
    "<p><b>{n}</b> parties</p>",
    '<p>{ok ? "Oui" : "Non"}</p>',
    '<p aria-label={"Fermer"} />',
    "<p title={`Salut`} />",
    'const R = [{ label: "Audio" }];',
    "<p>{`Salut ${n}`}</p>",
    "<p>{ok ? `Salut ${n}` : null}</p>",
    "<p title={`Salut ${n}`} />",
    "<p>{ok && `Salut ${n}`}</p>",
    'const R = [{ label: ok ? "A" : "B" }];',
    "<p>OK</p>",
    "<p>{a}V · {b}D</p>",
    "<p>{a}, à {b}</p>",
    "<p>· v</p>",
    'const R = [{ aside: "de 2 à 8" }];',
    'const R = [{ erreur: "Trop d essais" }];',
    'const R = [{ erreur: "Fini" }];',
    "const R = [{ label: `Salut ${n}` }];",
  ];
  for (const source of A_SIGNALER) {
    it(`signale ${source}`, () => {
      assert.ok(fuitesDeTexte(source).length >= 1);
    });
  }

  const A_LAISSER = [
    "const f = (a: number, b: number) => a < b;",
    "const m = new Map<string, number>();",
    "<span>&nbsp;</span>",
    "<span>🎮</span>",
    '<div className="flex gap-2" />',
    "<p>{t.menu.jouer}</p>",
    "// <b>Jouer</b>",
    'const R = [{ erreur: "trop-d-essais" }];',
    '<p className={`flex ${ok ? "a" : "b"}`} />',
    "const R = [{ label: t.menu.jouer }];",
    'const R = [{ label: ok ? t.a : t.b }];',
  ];
  for (const source of A_LAISSER) {
    it(`laisse passer ${source}`, () => {
      assert.deepEqual(fuitesDeTexte(source), []);
    });
  }

  for (const fichier of ECRANS_TRADUITS) {
    it(`${fichier} n'a plus de texte en dur`, () => {
      assert.deepEqual(fuitesDeTexte(readFileSync(join(RACINE, fichier), "utf8")), []);
    });
  }
});
