import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Un réglage des Options doit changer ce qu'on voit.
 *
 * « Rythme du reveal » était le seul réglage de temps des Options, et il ne
 * réglait plus rien : il divisait l'horloge du projecteur du duel, retiré le
 * 4 octobre 2026 ; ni le récapitulatif du Multijoueur ni la trappe de la
 * royale ne le lisent — la seconde est réglée par le serveur pour toute la
 * table. Qui cherchait plus de temps le trouvait, le réglait, et rien ne
 * bougeait (audit d'accessibilité du 20 novembre 2026). Il a vécu encore
 * dans les pièces du reveal du debug, jusqu'à leur retrait le 4 décembre
 * 2026 : il ne règle plus rien nulle part.
 */
const racine = join(import.meta.dirname, "..", "..");
const lire = (f: string) => readFileSync(join(racine, f), "utf8");

describe("les Options ne proposent que des réglages qui agissent", () => {
  it("n'offrent plus le rythme du reveal", () => {
    assert.doesNotMatch(lire("components/quiz/options/sections.tsx"), /ChoixDuRythme/);
  });

  it("« Énoncé affiché d'un coup » arrête bien la frappe", () => {
    // Le réglage s'écrit dans les Options ; c'est la machine à écrire qui
    // doit le lire, sans quoi il ne ferait rien.
    assert.match(lire("components/quiz/reveal/machine-a-ecrire.tsx"), /readEnonceEntier/);
  });

});
