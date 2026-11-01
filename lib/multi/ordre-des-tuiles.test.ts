import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ordreDesTuiles } from "./ordre-des-tuiles";

/** Comme au contenu : la bonne réponse rangée la première. */
const CHOIX = ["Canberra", "Sydney", "Melbourne", "Perth"];

describe("l'ordre des tuiles au projecteur", () => {
  it("reprend l'ordre que le joueur a vu en jouant", () => {
    const vu = ["Perth", "Melbourne", "Canberra", "Sydney"];
    assert.deepEqual(ordreDesTuiles(CHOIX, "q1", vu), vu);
  });

  it("sans ordre vu, la bonne réponse n'est pas toujours en haut à gauche", () => {
    const enTete = Array.from({ length: 40 }, (_, k) => ordreDesTuiles(CHOIX, `question-${k}`)[0]);
    assert.ok(enTete.filter((c) => c === "Canberra").length < 20, "la première tuile donnait la réponse");
    assert.ok(new Set(enTete).size >= 3, "toutes les propositions passent en tête, d'une question à l'autre");
  });

  it("le mélange de repli est le même à chaque rendu, donc sur chaque écran", () => {
    assert.deepEqual(ordreDesTuiles(CHOIX, "q7"), ordreDesTuiles(CHOIX, "q7"));
    assert.deepEqual([...ordreDesTuiles(CHOIX, "q7")].sort(), [...CHOIX].sort());
  });

  it("un ordre vu qui ne porte plus les mêmes propositions est ignoré", () => {
    const perime = ["Perth", "Melbourne", "Canberra", "Darwin"];
    assert.deepEqual(ordreDesTuiles(CHOIX, "q1", perime), ordreDesTuiles(CHOIX, "q1"));
  });
});
