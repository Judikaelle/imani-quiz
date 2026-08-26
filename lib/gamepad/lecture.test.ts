import assert from "node:assert/strict";
import test from "node:test";
import { aUneActivite, boutonsEnfonces, lireDirection, type PadLu } from "./lecture";

const pad = (o: Partial<PadLu> & { presses?: number[] } = {}): PadLu => ({
  mapping: o.mapping ?? "standard",
  buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: (o.presses ?? []).includes(i) })),
  axes: o.axes ?? [0, 0, 0, 0],
});

test("croix directionnelle du mapping standard", () => {
  assert.equal(lireDirection(pad({ presses: [12] })), "up");
  assert.equal(lireDirection(pad({ presses: [13] })), "down");
  assert.equal(lireDirection(pad({ presses: [14] })), "left");
  assert.equal(lireDirection(pad({ presses: [15] })), "right");
});

test("stick gauche, zone morte respectée", () => {
  assert.equal(lireDirection(pad({ axes: [0, -0.9, 0, 0] })), "up");
  assert.equal(lireDirection(pad({ axes: [0.9, 0, 0, 0] })), "right");
  assert.equal(lireDirection(pad({ axes: [0.4, -0.4, 0, 0] })), null, "sous la zone morte, rien ne bouge");
});

test("pilote xpad ancien : la croix sur les deux derniers de huit axes", () => {
  assert.equal(lireDirection(pad({ axes: [0, 0, 0, 0, 0, 0, 0, -1] })), "up");
  assert.equal(lireDirection(pad({ axes: [0, 0, 0, 0, 0, 0, 1, 0] })), "right");
});

test("les gâchettes au repos ne valent pas une direction", () => {
  // Sur beaucoup de manettes, les axes 4 et 5 reposent à -1 : les lire
  // donnerait une direction permanente, et la navigation partirait seule.
  assert.equal(lireDirection(pad({ axes: [0, 0, 0, 0, -1, -1, 0, 0] })), null);
});

test("chapeau DirectInput sur dix axes", () => {
  const chapeau = (v: number) => pad({ axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, v] });
  assert.equal(lireDirection(chapeau(-1)), "up");
  assert.equal(lireDirection(chapeau(-0.43)), "right");
  assert.equal(lireDirection(chapeau(0.14)), "down");
  assert.equal(lireDirection(chapeau(0.71)), "left");
  // Au repos, la valeur sort de l'intervalle : aucune direction.
  assert.equal(lireDirection(chapeau(3.29)), null);
});

test("aUneActivite : n'importe quel bouton suffit", () => {
  // C'est le cœur du correctif : appuyer sur X ou sur une gâchette doit
  // allumer le mode manette, même si ce bouton ne sert à rien d'autre.
  assert.equal(aUneActivite(pad()), false);
  for (const b of [0, 3, 6, 9, 16]) assert.equal(aUneActivite(pad({ presses: [b] })), true, `bouton ${b}`);
  assert.equal(aUneActivite(pad({ axes: [0, -0.8, 0, 0] })), true, "un axe poussé aussi");
});

test("boutonsEnfonces liste les numéros, pour le diagnostic", () => {
  assert.deepEqual(boutonsEnfonces(pad({ presses: [1, 7] })), [1, 7]);
});
