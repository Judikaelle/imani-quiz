import assert from "node:assert/strict";
import test from "node:test";
import { peutDebugger } from "./acces";

test("le mode debug est réservé aux comptes nommés", () => {
  assert.equal(peutDebugger("pierre"), true);
  assert.equal(peutDebugger("tony"), true);
});

test("les comptes de démonstration en sont écartés", () => {
  // Ils servent à faire essayer le jeu : un écran qui détaille le corpus et
  // rejoue des animations n'a rien à leur montrer, et déroute qui découvre.
  //
  // Une session de démonstration ne s'appelle jamais « demo » : elle porte le
  // préfixe, le prénom choisi et un suffixe aléatoire. C'est cette forme-là
  // qu'il faut écarter, et c'est elle qu'on éprouve.
  assert.equal(peutDebugger("demo:Testeuse|a1b2c3"), false);
  assert.equal(peutDebugger("demo:Pierre|ff00aa"), false);
  // « demo » tout court est l'identifiant de connexion, jamais celui d'une
  // session : le rencontrer ici signifierait un compte nommé ainsi.
  assert.equal(peutDebugger("demo"), true);
});

test("sans session, personne", () => {
  assert.equal(peutDebugger(null), false);
  assert.equal(peutDebugger(undefined), false);
  assert.equal(peutDebugger(""), false);
});
