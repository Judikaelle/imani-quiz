import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { consequenceDuDepart } from "./regles";

/**
 * Quitter une partie dit ce que le départ coûte, et ne se fait que d'un
 * endroit.
 *
 * Deux chemins de sortie ont coexisté : la barre système, qui passe par
 * `consequenceDuDepart`, et un « Quitter » dans l'en-tête de la question, dont
 * le texte a d'abord été écrit en dur — « la partie continue sans toi » —,
 * puis commun (SortieDePartie, 0.54.1). Pierre a retiré le second le
 * 10 octobre 2026 : on quitte par le bouton d'accueil ou le menu de pause, et
 * c'est la barre système qui confirme. Chaque écran de partie lui déclare donc
 * la conséquence, et elle seule l'affiche.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const ECRANS = ["components/multi/multi-play.tsx", "components/royale/royale-play.tsx"];

describe("la sortie d'une partie", () => {
  for (const ecran of ECRANS) {
    it(`${ecran} déclare la conséquence à la barre système, et n'a plus son propre « Quitter »`, () => {
      const source = readFileSync(join(RACINE, ecran), "utf8");
      assert.match(source, /setPartieEnCours\(.*,\s*depart\);/, "la barre système ne reçoit plus `depart`");
      assert.doesNotMatch(source, /SortieDePartie/, "un « Quitter » est revenu dans l'écran de partie");
      assert.doesNotMatch(source, /continue sans toi\.\s*<\/span>/, "un texte de départ écrit en dur");
    });
  }

  it("la confirmation de la barre système affiche la conséquence qu'on lui déclare", () => {
    const source = readFileSync(join(RACINE, "components/ui/system-bar.tsx"), "utf8");
    assert.match(source, /\{consequence \?\?/, "la confirmation n'affiche plus la conséquence");
  });

  it("annonce l'arrêt quand partir laisse moins de deux personnes", () => {
    assert.match(consequenceDuDepart("playing", false, ["bot:bip"]), /s'arrêtera/);
    assert.match(consequenceDuDepart("playing", false, ["tony", "bot:bip"]), /continue sans toi/);
  });
});
