import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

/**
 * Les fenêtres modales tiennent ce qu'elles promettent.
 *
 * `aria-modal="true"` dit aux technologies d'assistance que rien n'existe
 * derrière. Deux fenêtres sur trois le disaient sans le tenir : la tabulation
 * ressortait vers la page du dessous — des propositions qu'on ne voit pas, un
 * « Lancer la partie » caché sous le voile. Et le tuto, rendu dans un écran en
 * `relative z-10`, laissait la barre système et les stickers passer par-dessus
 * son voile.
 *
 * Ce test lit les sources : il ne voit pas le focus bouger, seulement que le
 * piège est posé. Le comportement se vérifie au clavier.
 */
const RACINE = join(import.meta.dirname, "..", "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx$/.test(nom) ? [chemin] : [];
  });
}

const MODALES = ["components", "app"]
  .flatMap((d) => sources(join(RACINE, d)))
  .filter((f) => readFileSync(f, "utf8").includes('aria-modal="true"'));
const MISE_EN_PAGE = readFileSync(join(RACINE, "app", "layout.tsx"), "utf8");

describe("une fenêtre modale", () => {
  it("existe bien quelque part — sinon ce test ne regarde plus rien", () => {
    assert.ok(MODALES.length >= 3, MODALES.join(", "));
  });

  it("retient le focus et le rend en partant", () => {
    const sansPiege = MODALES.filter((f) => !readFileSync(f, "utf8").includes("usePiegeAFocus(")).map((f) => relative(RACINE, f));
    assert.deepEqual(sansPiege, []);
  });

  it("passe par un portail, sauf si elle est montée à la racine", () => {
    // Montée ailleurs, elle hérite du contexte d'empilement de son écran, et
    // son z-index ne vaut que dedans.
    const enferme = MODALES.filter((f) => {
      const chemin = relative(RACINE, f).replace(/\.tsx$/, "");
      const alaRacine = MISE_EN_PAGE.includes(`"@/${chemin}"`);
      return !alaRacine && !readFileSync(f, "utf8").includes("createPortal(");
    }).map((f) => relative(RACINE, f));
    assert.deepEqual(enferme, []);
  });
});

describe("la variante dark:", () => {
  it("ne vaut pas sur un fond clair", () => {
    // <html> porte `dark` en dur : la variante qui la lisait posait ses
    // couleurs pâles sur Guimauve, Papier et Ciel.
    const css = readFileSync(join(RACINE, "app", "globals.css"), "utf8");
    const variante = /@custom-variant dark \(([^;]+)\);/.exec(css)?.[1] ?? "";
    assert.match(variante, /data-ton="clair"/, `variante : ${variante}`);
    assert.doesNotMatch(variante, /\.dark\b/, `variante : ${variante}`);
  });
});
