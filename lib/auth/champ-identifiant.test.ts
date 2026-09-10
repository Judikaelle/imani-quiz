import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Le champ où l'on tape son identifiant, et ce que le téléphone en fait.
 *
 * iOS comme Android mettent d'office une majuscule au premier caractère d'un
 * champ texte : on tape « tony », le champ écrit « Tony ». Le roster est en
 * minuscules, et la connexion échouait donc sur un téléphone alors que les
 * mêmes identifiants passaient sur un ordinateur — asymétrie qui envoie
 * chercher la panne partout sauf au bon endroit.
 *
 * `findUser` pardonne maintenant la casse (voir session.test.ts), mais ce
 * champ n'a aucune raison de se battre contre ce qu'on lui donne. Le garde
 * est sur la source : aucun navigateur d'essai ne simule un clavier tactile,
 * et l'attribut disparaîtrait sans que rien ne le dise.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const formulaire = readFileSync(join(RACINE, "components", "auth", "login-form.tsx"), "utf8");

test("l'identifiant ne se fait ni capitaliser ni corriger", () => {
  for (const attribut of ['autoCapitalize="none"', 'autoCorrect="off"', "spellCheck={false}"]) {
    assert.ok(formulaire.includes(attribut), `${attribut} manque au champ Identifiant`);
  }
});

test("le prénom affiché, lui, garde sa majuscule", () => {
  // Il n'est comparé à rien : c'est un prénom, et « Tony » s'écrit ainsi.
  // Une seule pose de chaque attribut, donc — pas une sur chaque champ.
  assert.equal(formulaire.match(/autoCapitalize="none"/g)?.length, 1);
});
