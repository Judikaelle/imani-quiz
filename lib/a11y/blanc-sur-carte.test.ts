import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Du texte blanc sur la couleur de la carte : illisible sur les fonds clairs.
 *
 * `--card` vaut #ffffff sur Guimauve et Ciel, #fffdf8 sur Papier (voir
 * feuilleDApparence) : un contraste de 1,00 à 1,02. La légende de la manette —
 * « Valider », « Retour » — y écrivait en `text-white`, et disparaissait pour
 * qui joue à la manette sur un fond clair, le cas principal sur Steam.
 * lib/apparence.test.ts vérifie les palettes ; ce test-ci, les couleurs
 * écrites en dur dans les composants.
 */
const RACINE = join(import.meta.dirname, "..", "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return nom.endsWith(".tsx") ? [chemin] : [];
  });
}

/** Les balises ouvrantes qui écrivent en blanc sur un fond tiré de `--card`. */
function blancSurCarte(source: string): string[] {
  return [...source.matchAll(/<[A-Za-z][^<>]*>/g)]
    .map((m) => m[0])
    .filter((b) => /className="[^"]*\btext-white\b/.test(b) && /background:\s*"[^"]*var\(--card\)/.test(b))
    .map((b) => b.replace(/\s+/g, " ").slice(0, 100));
}

describe("le texte posé sur la carte", () => {
  it("n'est jamais blanc", () => {
    const fautifs = [...sources(join(RACINE, "components")), ...sources(join(RACINE, "app"))].flatMap((f) =>
      blancSurCarte(readFileSync(f, "utf8")).map((b) => `${f.replace(RACINE + "/", "")} : ${b}`),
    );
    assert.deepEqual(fautifs, []);
  });

  it("reconnaît la forme fautive, et ne s'occupe que de la carte", () => {
    // Sans ce contre-exemple, le test du dessus passerait aussi avec un motif
    // qui ne trouve rien. Le second dit seulement que ce détecteur-ci ne
    // regarde pas les aplats vifs — PAS que le blanc y est permis : il y fait
    // 2,09:1, et lib/a11y/blanc-sur-vif.test.ts l'interdit. L'audit du
    // 14 novembre 2026 avait lu ce contre-exemple comme une autorisation.
    assert.equal(
      blancSurCarte(`<span className="px-3 text-white" style={{ background: "color-mix(in srgb, var(--card) 80%, transparent)" }}>`)
        .length,
      1,
    );
    assert.equal(blancSurCarte(`<span className="text-white" style={{ background: "var(--candy-win)" }}>`).length, 0);
  });
});
