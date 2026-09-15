import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";

/**
 * Les écrans lisent-ils tous le réglage des effets sonores ?
 *
 * La salle de Playoffs appelait `useDuelSounds(true, 0.75)` — en dur. Elle
 * était le seul écran du jeu à ignorer « Effets sonores » : un joueur qui les
 * avait coupés entendait quand même le sticker entre deux manches et le
 * verdict du match. Et les parcours posent `duel-fx: off` sans que cet écran
 * le regarde.
 *
 * Le réglage a donc une porte unique, `useEffetsDuJeu`, et ce garde ferme
 * l'autre pour les écrans DE JEU.
 *
 * Le mode debug en est exclu, et volontairement : son tableau de bord a son
 * propre interrupteur pour écouter un son isolé, et le simulateur de match
 * joue muet. Ce sont des outils de mise au point, pas des écrans qu'un joueur
 * ouvre — imposer le réglage du joueur là-bas reviendrait à retirer un
 * réglage, pas à en respecter un.
 */
const COMPOSANTS = join(import.meta.dirname, "..", "..", "components");

function fichiers(dossier: string): string[] {
  return readdirSync(dossier, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? fichiers(join(dossier, e.name)) : e.name.endsWith(".tsx") ? [join(dossier, e.name)] : [],
  );
}

describe("le réglage des effets sonores", () => {
  it("n'a qu'une porte : aucun écran ne branche le son lui-même", () => {
    const fautifs = fichiers(COMPOSANTS)
      .filter((f) => !f.includes(`${sep}debug${sep}`))
      .filter((f) => readFileSync(f, "utf8").includes("useDuelSounds("));
    assert.deepEqual(
      fautifs.map((f) => f.slice(f.indexOf("components"))),
      [],
      "ces écrans appellent useDuelSounds au lieu de useEffetsDuJeu, et peuvent donc ignorer le réglage",
    );
  });
});
