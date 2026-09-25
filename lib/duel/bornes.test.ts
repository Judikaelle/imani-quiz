import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { BORNES, borner, formatDeMatch } from "./bornes";

describe("borner — un réglage de création ramené à ce qui est jouable", () => {
  it("laisse passer une valeur dans les bornes", () => {
    assert.equal(borner(15, BORNES.chrono), 15);
    assert.equal(borner(3, BORNES.questions), 3);
  });

  it("ramène un chrono nul ou négatif au plus court, un chrono géant au plus long", () => {
    assert.equal(borner(0, BORNES.chrono), BORNES.chrono.min);
    assert.equal(borner(-4, BORNES.chrono), BORNES.chrono.min);
    assert.equal(borner(1e9, BORNES.chrono), BORNES.chrono.max);
  });

  it("remplace ce qui n'est pas un nombre par la valeur par défaut", () => {
    assert.equal(borner(Number.NaN, BORNES.questions), BORNES.questions.defaut);
    assert.equal(borner(Number.POSITIVE_INFINITY, BORNES.chrono), BORNES.chrono.defaut);
    assert.equal(borner("20", BORNES.questions), BORNES.questions.defaut);
    assert.equal(borner(undefined, BORNES.bots), 0);
  });

  it("arrondit à l'entier : une demi-question n'existe pas", () => {
    assert.equal(borner(2.6, BORNES.bots), 3);
  });
});

describe("formatDeMatch", () => {
  it("garde un format que le jeu sait jouer, ramène le reste au BO3", () => {
    assert.equal(formatDeMatch(5), 5);
    assert.equal(formatDeMatch(1000), 3);
    assert.equal(formatDeMatch(4), 3);
  });
});
