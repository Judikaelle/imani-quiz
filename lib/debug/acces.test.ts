import assert from "node:assert/strict";
import test from "node:test";
import { peutDebugger } from "./acces";

test("le mode debug est réservé aux administrateurs", () => {
  assert.equal(peutDebugger("pierre"), true);
  assert.equal(peutDebugger("tony"), true);
});

test("un joueur inscrit n'y a pas accès", () => {
  // La règle était « tout compte nommé », vraie tant que les comptes nommés
  // étaient les deux personnes qui font le jeu. Avec l'inscription libre de
  // la V1, n'importe qui aurait pu réécrire les questions dans la base de
  // Hyphe, les marquer vérifiées et vider le journal d'erreurs. Décidé par
  // Pierre le 20 novembre 2026 : joueur et administrateur se séparent.
  assert.equal(peutDebugger("lea"), false);
  assert.equal(peutDebugger("demo"), false);
});

test("les comptes de démonstration en sont écartés", () => {
  // Une session de démonstration porte le préfixe, le prénom choisi et un
  // suffixe aléatoire — et un prénom d'administrateur n'y change rien.
  assert.equal(peutDebugger("demo:Testeuse|a1b2c3"), false);
  assert.equal(peutDebugger("demo:Pierre|ff00aa"), false);
});

test("la casse et les espaces ne font pas un autre administrateur, ni n'en défont un", () => {
  assert.equal(peutDebugger(" Pierre "), true);
});

test("sans session, personne", () => {
  assert.equal(peutDebugger(null), false);
  assert.equal(peutDebugger(undefined), false);
  assert.equal(peutDebugger(""), false);
});
