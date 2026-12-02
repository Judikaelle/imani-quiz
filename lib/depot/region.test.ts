import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

/**
 * Les fonctions tournent à côté des bases.
 *
 * Elles tournaient à Washington (`iad1`, la région par défaut de Vercel)
 * pendant que les deux bases Turso sont à Dublin (`aws-eu-west-1`) : chaque
 * relevé, une fois par seconde et par joueur, traversait l'Atlantique pour
 * chaque requête à la base (mesure du 2 décembre 2026). Déplacer une base
 * demande de déplacer les fonctions avec elle.
 */
describe("la région des fonctions", () => {
  it("est Dublin, celle des bases Turso", () => {
    const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { regions?: string[] };
    assert.deepEqual(config.regions, ["dub1"]);
  });
});
