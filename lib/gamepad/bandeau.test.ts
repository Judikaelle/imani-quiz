import assert from "node:assert/strict";
import test from "node:test";
import { bandeauSuivant } from "./bandeau";

test("« Manette déconnectée » reste tant que la manette manque", () => {
  // Il partait au bout de 2,5 s, chrono et saignée courant toujours. Audit
  // d'accessibilité du 20 novembre 2026.
  assert.equal(bandeauSuivant("deconnectee", "delai"), "deconnectee");
});

test("il s'en va quand elle revient, ou quand on passe au clavier ou à la souris", () => {
  assert.equal(bandeauSuivant("deconnectee", "branchee"), "detectee");
  assert.equal(bandeauSuivant("deconnectee", "autre-geste"), "aucun");
});

test("« Manette détectée » reste passager, et un geste ne l'efface pas", () => {
  assert.equal(bandeauSuivant("aucun", "branchee"), "detectee");
  assert.equal(bandeauSuivant("detectee", "delai"), "aucun");
  assert.equal(bandeauSuivant("detectee", "autre-geste"), "detectee");
});

test("se débrancher l'affiche, d'où qu'on parte", () => {
  for (const depart of ["aucun", "detectee", "deconnectee"] as const) {
    assert.equal(bandeauSuivant(depart, "debranchee"), "deconnectee");
  }
});
