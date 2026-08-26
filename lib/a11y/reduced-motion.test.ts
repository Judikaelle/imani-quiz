import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Sous prefers-reduced-motion, la feuille de style coupe les animations d'un
 * `animation: none`. Une animation qui va de l'état naturel vers l'état voulu
 * — un `to { … }` — laisse alors l'élément dans son état de départ : une
 * capsule de verdict vide, une encre invisible.
 *
 * D'où la règle : toute animation décorative part d'un état décalé et revient
 * à l'état naturel. `from { width: 0 }` plutôt que `to { width: 50% }`.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "..", "app", "globals.css"), "utf8");

/** Le corps du bloc `@media (prefers-reduced-motion: reduce)` qui coupe les animations. */
function blocMouvementReduit(): string {
  // `.duel-rise,` n'apparaît qu'à l'intérieur de ce bloc : on remonte de là
  // vers son ouverture, plutôt que de chercher la première règle @media venue.
  const liste = CSS.indexOf(".duel-rise,");
  assert.notEqual(liste, -1, "la liste des animations coupées est introuvable");
  const i = CSS.lastIndexOf("@media (prefers-reduced-motion: reduce)", liste);
  assert.notEqual(i, -1, "le bloc de mouvement réduit est introuvable");
  return CSS.slice(i, CSS.indexOf("animation: none;", i));
}

/** Le corps d'un `@keyframes` nommé. */
function keyframes(nom: string): string {
  const i = CSS.indexOf(`@keyframes ${nom} {`);
  assert.notEqual(i, -1, `@keyframes ${nom} est introuvable`);
  // Les keyframes contiennent des blocs imbriqués : on compte les accolades.
  let profondeur = 0;
  for (let j = CSS.indexOf("{", i); j < CSS.length; j++) {
    if (CSS[j] === "{") profondeur++;
    else if (CSS[j] === "}" && --profondeur === 0) return CSS.slice(i, j + 1);
  }
  throw new Error(`@keyframes ${nom} n'est pas refermé`);
}

test("la capsule de verdict est coupée sous mouvement réduit", () => {
  const bloc = blocMouvementReduit();
  for (const sel of [".duel-verdict", ".duel-verdict::before", ".duel-verdict::after", ".duel-verdict > span"]) {
    assert.ok(bloc.includes(sel), `${sel} devrait figurer parmi les animations coupées`);
  }
});

test("ses animations reviennent à l'état naturel, jamais l'inverse", () => {
  for (const nom of ["duel-verdict-fill", "duel-verdict-ink"]) {
    const corps = keyframes(nom);
    assert.match(corps, /\bfrom\s*\{/, `${nom} doit partir d'un état décalé`);
    assert.doesNotMatch(
      corps,
      /\bto\s*\{/,
      `${nom} : un « to » laisserait la capsule vide quand l'animation est coupée`,
    );
  }
  // Le rebond va de 0 % à 100 % : c'est le 100 % qui doit être l'état naturel.
  const pop = keyframes("duel-verdict-pop");
  assert.match(pop, /100%\s*\{[^}]*transform:\s*none/, "le rebond doit finir sans transformation");
});
