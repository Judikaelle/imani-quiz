import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { forcerLeMouvementReduit } from "./mouvement";

/**
 * « Réduire les animations », dans les Options, vaut le réglage du système.
 *
 * Le jeu savait déjà se calmer sous `prefers-reduced-motion` — vingt et un
 * blocs de la feuille de style, et une dizaine d'écrans qui le demandaient à
 * `matchMedia`. Mais seulement si le système le demandait, et l'application
 * de Steam n'y donne pas accès (audit d'accessibilité du 20 novembre 2026).
 * Le réglage du jeu ne réécrit pas ces règles : il fait valoir les mêmes.
 */

/** Une règle `@media` telle que le CSSOM la donne, réduite à ce qu'on touche. */
function regleMedia(texte: string) {
  const media = texte.split(",").map((m) => m.trim());
  return {
    media: Object.assign(media, {
      get mediaText() {
        return media.join(", ");
      },
      appendMedium: (m: string) => void (media.includes(m) || media.push(m)),
      deleteMedium: (m: string) => void media.splice(media.indexOf(m), 1),
    }),
  };
}

describe("le mouvement réduit des Options", () => {
  it("fait valoir les règles de mouvement réduit de la feuille", () => {
    const reduit = regleMedia("(prefers-reduced-motion: reduce)");
    const autre = regleMedia("(max-width: 640px)");
    // Une règle ordinaire n'a pas de `media` : elle est passée.
    forcerLeMouvementReduit([{ cssRules: [reduit, autre, {}] }], true);
    assert.ok(Array.from(reduit.media).includes("all"), "la règle doit s'appliquer à tous");
    assert.ok(!Array.from(autre.media).includes("all"), "les autres règles ne bougent pas");
  });

  it("rend la main au système quand on le décoche", () => {
    const reduit = regleMedia("(prefers-reduced-motion: reduce)");
    const feuilles = [{ cssRules: [reduit] }];
    forcerLeMouvementReduit(feuilles, true);
    forcerLeMouvementReduit(feuilles, true);
    forcerLeMouvementReduit(feuilles, false);
    assert.deepEqual(Array.from(reduit.media), ["(prefers-reduced-motion: reduce)"]);
  });

  it("passe une feuille illisible sans s'arrêter", () => {
    const reduit = regleMedia("(prefers-reduced-motion: reduce)");
    const illisible = {
      get cssRules(): never {
        throw new Error("SecurityError");
      },
    };
    forcerLeMouvementReduit([illisible, { cssRules: [reduit] }], true);
    assert.ok(Array.from(reduit.media).includes("all"));
  });

  it("est la seule porte vers prefers-reduced-motion côté écran", () => {
    // Un écran qui demanderait encore à `matchMedia` ignorerait le réglage du jeu.
    const racine = join(import.meta.dirname, "..", "..");
    const fichiers = (d: string): string[] =>
      readdirSync(d).flatMap((n) => {
        const c = join(d, n);
        if (statSync(c).isDirectory()) return fichiers(c);
        return /\.tsx?$/.test(n) && !n.includes(".test.") ? [c] : [];
      });
    const fautifs = ["components", "lib", "app"]
      .flatMap((d) => fichiers(join(racine, d)))
      .filter((f) => !f.endsWith(join("lib", "a11y", "mouvement.ts")))
      .filter((f) => /matchMedia\??\.?\(\s*["'`]\(prefers-reduced-motion/.test(readFileSync(f, "utf8")))
      .map((f) => f.replace(racine, ""));
    assert.deepEqual(fautifs, []);
  });
});

/**
 * L'énoncé s'écrivait lettre à lettre même sous mouvement réduit : la frappe
 * est animée en JavaScript, hors de portée de la feuille (audit du
 * 20 novembre 2026). Il paraît maintenant entier ; sa lecture garde sa durée.
 * Le rendu lui-même se regarde — ce garde vérifie seulement que la machine à
 * écrire demande.
 */
describe("la machine à écrire", () => {
  it("pose l'énoncé entier quand le mouvement est réduit", () => {
    const source = readFileSync(join(import.meta.dirname, "..", "..", "components", "quiz", "reveal", "machine-a-ecrire.tsx"), "utf8");
    assert.match(source, /useMouvementReduit\(\)/);
    assert.match(source, /calme\s*\?\s*\{\s*ecrits:\s*texte\.length/);
  });
});
