import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { marqueDuVerdict } from "./marque-du-verdict";

/**
 * Le juste et le raté se disent aussi par une forme.
 *
 * En deutéranopie, le vert et le rouge du verdict se confondent presque (voir
 * lib/a11y/marque-du-verdict.ts). Deux aplats ne disaient juste ou raté que
 * par eux : les tuiles corrigées de l'Entraînement, où rien ne séparait la
 * bonne réponse du mauvais choix, et la pastille de chaque colonne au
 * projecteur à trois ou quatre joueurs. Ce test lit leur source : il ne
 * rend pas les écrans, et ne dit donc rien d'un aplat ajouté ailleurs.
 */
const RACINE = join(import.meta.dirname, "..", "..");

describe("la marque d'un verdict", () => {
  it("est une coche pour juste, une croix pour raté", () => {
    assert.equal(marqueDuVerdict(true), "✓");
    assert.equal(marqueDuVerdict(false), "✗");
  });

  for (const fichier of ["components/solo/solo-play.tsx", "components/multi/reveal-petites-tables.tsx"]) {
    it(`accompagne le vert et le rouge dans ${fichier}`, () => {
      const source = readFileSync(join(RACINE, fichier), "utf8");
      assert.match(source, /aria-hidden="true"[^>]*>\s*\{marqueDuVerdict\(/);
    });
  }
});
