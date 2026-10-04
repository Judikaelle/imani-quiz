import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { redirectionDeSalle } from "@/lib/multi/garde-salle";

const classique = { partie: { modeDeJeu: "classique" } };
const royale = { partie: { modeDeJeu: "royale" } };

describe("qui ouvre une salle, et sur quel écran", () => {
  it("renvoie une royale ouverte par l'écran du Multijoueur vers le sien", () => {
    // Un code de royale tapé dans « Rejoindre » du Multijoueur ouvrait
    // /multi/<id> : l'écran du Multijoueur se dessinait par-dessus une royale,
    // sans vies ni grille.
    assert.equal(redirectionDeSalle(royale, "multi", "abc"), "/royale/abc");
  });

  it("renvoie qui n'en fait pas partie vers l'écran du mode, plutôt que de le laisser attendre", () => {
    // Sans garde, le sondage refusait (403) un compte étranger à la salle, et
    // l'écran tournait pour toujours, bandeau hors ligne compris.
    assert.equal(redirectionDeSalle(null, "multi", "abc"), "/multi");
    assert.equal(redirectionDeSalle(null, "royale", "abc"), "/royale");
  });

  it("renvoie une partie classique ouverte par l'écran de la royale vers le sien", () => {
    assert.equal(redirectionDeSalle(classique, "royale", "abc"), "/multi/abc");
  });

  it("laisse chacun là où il est attendu", () => {
    assert.equal(redirectionDeSalle(classique, "multi", "abc"), null);
    assert.equal(redirectionDeSalle(royale, "royale", "abc"), null);
  });

  it("est la garde des deux pages", () => {
    const racine = join(import.meta.dirname, "..", "..");
    for (const page of [["app", "multi", "[id]", "page.tsx"], ["app", "royale", "[id]", "page.tsx"]]) {
      assert.match(readFileSync(join(racine, ...page), "utf8"), /redirectionDeSalle\(/, `${page.join("/")} ne passe pas par la garde`);
    }
  });
});
