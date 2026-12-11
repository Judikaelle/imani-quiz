import { test } from "node:test";
import assert from "node:assert/strict";
import { signalementSuivant } from "./file";

const ids = ["a", "b", "c"];

test("sans rien d'envoyé, la fenêtre commence par le premier", () => {
  assert.equal(signalementSuivant(ids, new Set(), null), "a");
});

test("après un envoi, on passe au suivant, pas au premier", () => {
  assert.equal(signalementSuivant(ids, new Set(["b"]), "b"), "c");
});

test("au bout de la liste, on revient à celui qu'on avait sauté", () => {
  assert.equal(signalementSuivant(ids, new Set(["b", "c"]), "c"), "a");
});

test("celui qu'on regarde reste affiché tant qu'il n'est pas parti", () => {
  assert.equal(signalementSuivant(ids, new Set(["a"]), "b"), "b");
});

test("tout envoyé : plus rien à montrer", () => {
  assert.equal(signalementSuivant(ids, new Set(ids), "c"), null);
  assert.equal(signalementSuivant([], new Set(), null), null);
});

test("un courant disparu de la liste fait repartir du début", () => {
  assert.equal(signalementSuivant(ids, new Set(["a"]), "z"), "b");
});
