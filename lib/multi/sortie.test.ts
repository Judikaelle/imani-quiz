import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { consequenceDuDepart } from "./regles";

/**
 * Le bouton « Quitter » d'un écran de partie dit ce que dit la barre système.
 *
 * Deux chemins de sortie coexistent : la barre système, qui passe par
 * `consequenceDuDepart`, et la confirmation en ligne de l'écran, dont le texte
 * était écrit en dur — « la partie continue sans toi ». À deux humains, ou
 * seul avec des bots, la partie s'arrête pourtant : pour le même geste, les
 * deux disaient l'inverse.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const ECRANS = ["components/multi/multi-play.tsx", "components/royale/royale-play.tsx"];

describe("la confirmation de départ en ligne", () => {
  for (const ecran of ECRANS) {
    it(`${ecran} lit la conséquence au lieu de l'écrire`, () => {
      const source = readFileSync(join(RACINE, ecran), "utf8");
      assert.doesNotMatch(source, /continue sans toi\.\s*<\/span>/, "un texte de départ écrit en dur");
      assert.match(source, /\{depart \?\?/, "la confirmation ne lit plus `depart`");
    });
  }

  it("annonce l'arrêt quand partir laisse moins de deux personnes", () => {
    assert.match(consequenceDuDepart("playing", false, ["bot:bip"]), /s'arrêtera/);
    assert.match(consequenceDuDepart("playing", false, ["tony", "bot:bip"]), /continue sans toi/);
  });
});
