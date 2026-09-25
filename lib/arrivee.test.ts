import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { ARRIVEES, ARRIVEE_PAR_DEFAUT, estArrivee } from "./arrivee";

const RACINE = join(import.meta.dirname, "..");
const CSS = readFileSync(join(RACINE, "app", "globals.css"), "utf8");

function imagesCles(nom: string): string | null {
  const debut = CSS.indexOf(`@keyframes ${nom} {`);
  if (debut === -1) return null;
  let profondeur = 0;
  for (let i = CSS.indexOf("{", debut); i < CSS.length; i++) {
    if (CSS[i] === "{") profondeur++;
    if (CSS[i] === "}" && --profondeur === 0) return CSS.slice(debut, i + 1);
  }
  return null;
}

/** Tous les fichiers .tsx de l'interface. */
function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((f) => {
    const chemin = join(dossier, f);
    if (statSync(chemin).isDirectory()) return fichiers(chemin);
    return chemin.endsWith(".tsx") ? [chemin] : [];
  });
}

describe("l'animation d'arrivée, au choix", () => {
  it("par défaut, le posé", () => {
    assert.equal(ARRIVEE_PAR_DEFAUT, "pose");
    assert.ok(estArrivee("fondu"));
    assert.ok(!estArrivee("rebond"), "le rebond n'est plus au catalogue");
  });

  it("chaque arrivée a son animation, et aucune ne prend `transform` aux blocs placés", () => {
    for (const a of ARRIVEES) {
      if (a.id === "aucune") continue;
      const images = imagesCles(`arrivee-${a.id}`);
      assert.ok(images, `arrivee-${a.id} n'a pas d'images-clés`);
      assert.doesNotMatch(images, /(^|[^-])transform\s*:/, `arrivee-${a.id} anime transform`);
      assert.match(CSS, new RegExp(`html\\[data-arrivee="${a.id}"\\]`), `arrivee-${a.id} n'est pas branchée sur l'attribut`);
    }
  });

  it("une seule règle porte la classe, et c'est elle qui lit le réglage", () => {
    // `duel-arrivee` existait déjà — l'arrivée du coureur en bout de course —,
    // et sa règle écrasait celle-ci : le choix des Options ne changeait rien.
    const regles = CSS.match(/^\.ui-arrivee\s*\{[^}]*\}/gm) ?? [];
    assert.equal(regles.length, 1);
    assert.match(regles[0], /var\(--arrivee-nom/);
  });

  it("plus aucun écran n'arrive en rebondissant", () => {
    // Le rebond était partout — `duel-drop` sur une vingtaine d'éléments,
    // `duel-boing` sur une quinzaine — et remplacer l'un avait laissé l'autre.
    // Seuls les catalogues du mode debug les nomment encore, pour les macarons.
    const catalogues = ["panneau-macarons.tsx", "animations-panel.tsx"];
    const fautifs = [join(RACINE, "app"), join(RACINE, "components")]
      .flatMap(fichiers)
      .filter((f) => !catalogues.some((c) => f.endsWith(c)))
      .filter((f) => /["'`\s](duel-drop|duel-pose|duel-boing)["'`\s]/.test(readFileSync(f, "utf8")));
    assert.deepEqual(fautifs.map((f) => f.slice(RACINE.length + 1)), []);
  });
});
