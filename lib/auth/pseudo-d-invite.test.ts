import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoDisplayName, makeDemoIdentity, prenomDeDemoRefuse } from "./demo";

/**
 * Un invité ne se fait pas passer pour Pierre ou Tony.
 *
 * Le contrôle comparait le pseudo saisi ; l'identité, elle, le tronquait à
 * vingt-quatre caractères APRÈS. « Pierre », dix-huit espaces et un « x »
 * passaient le contrôle et s'affichaient « Pierre ». Un caractère invisible
 * collé au nom passait aussi (audit du 1er décembre 2026).
 */
const ROSTER = ["pierre", "tony", "demo"];

describe("le pseudo d'un invité", () => {
  it("refuse un compte du jeu caché derrière des espaces et une troncature", () => {
    const prenom = `Pierre${" ".repeat(18)}x`;
    const affiche = demoDisplayName(makeDemoIdentity(prenom));
    assert.ok(
      prenomDeDemoRefuse(prenom, ROSTER) !== null || affiche?.trim().toLowerCase() !== "pierre",
      `accepté, et affiché « ${affiche} »`,
    );
  });

  it("refuse un compte du jeu caché derrière un caractère invisible", () => {
    for (const invisible of ["​", "‍", "⁠", "﻿", "­"]) {
      assert.equal(prenomDeDemoRefuse(`Pier${invisible}re`, ROSTER), "pseudo-d-un-compte", JSON.stringify(invisible));
    }
  });

  it("n'écrit dans l'identité ni caractère invisible ni suite d'espaces", () => {
    assert.equal(demoDisplayName(makeDemoIdentity("Lé​a   Martin")), "Léa Martin");
  });

  it("garde un pseudo ordinaire tel quel", () => {
    assert.equal(prenomDeDemoRefuse("Léa", ROSTER), null);
    assert.equal(demoDisplayName(makeDemoIdentity("Léa")), "Léa");
  });
});
