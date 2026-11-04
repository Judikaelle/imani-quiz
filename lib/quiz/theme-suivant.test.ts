import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { themeSuivant } from "./theme-suivant";

const THEMES = ["/audio/duel-menu/a.webm", "/audio/duel-menu/b.webm", "/audio/duel-menu/c.webm"];
// Les deux bouts du tirage et son milieu : c'est aux bords qu'un indice déborde.
const TIRAGES = [0, 0.5, 0.999999];

describe("themeSuivant — le menu enchaîne ses thèmes entiers", () => {
  it("ne rejoue jamais celui qui vient de finir", () => {
    for (const actuel of THEMES) {
      for (const tirage of TIRAGES) {
        const suivant = themeSuivant(THEMES, actuel, () => tirage);
        assert.notEqual(suivant, actuel);
        assert.ok(THEMES.includes(suivant!));
      }
    }
  });

  it("peut ouvrir sur n'importe lequel", () => {
    assert.deepEqual(
      TIRAGES.map((tirage) => themeSuivant(THEMES, null, () => tirage)),
      [THEMES[0], THEMES[1], THEMES[2]],
    );
  });

  it("rejoue le seul thème qu'il y a, et ne rend rien sans thème", () => {
    assert.equal(themeSuivant([THEMES[0]], THEMES[0], () => 0.5), THEMES[0]);
    assert.equal(themeSuivant([], null), null);
  });
});
