import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Ce qui part chez Vercel au déploiement.
 *
 * La CLI envoie le dossier de travail, filtré par .vercelignore seul. La liste
 * noire d'avant laissait partir tout ce qu'elle ne nommait pas — les copies
 * du dépôt faites par les agents, des dizaines de mégaoctets de captures, des
 * notes de travail — et une seule vidéo de trop faisait refuser le
 * déploiement. C'est maintenant une liste blanche, et une liste blanche a le
 * défaut inverse : oublier un dossier que le serveur lit casse la production.
 * Ce test garde les deux côtés.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const LIGNES = readFileSync(join(RACINE, ".vercelignore"), "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l !== "" && !l.startsWith("#"));
const GARDES = LIGNES.filter((l) => l.startsWith("!/")).map((l) => l.slice(2));

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx?$/.test(nom) && !nom.includes(".test.") ? [chemin] : [];
  });
}

describe(".vercelignore", () => {
  it("ignore tout par défaut", () => {
    assert.equal(LIGNES[0], "/*", "ce n'est plus une liste blanche : un dossier local partirait sans qu'on le nomme");
  });

  it("garde de quoi construire", () => {
    for (const requis of ["app", "components", "lib", "public", "package.json", "package-lock.json", "next.config.ts", "tsconfig.json"]) {
      assert.ok(GARDES.includes(requis), `${requis} ne partirait plus`);
    }
  });

  it("garde chaque dossier que le serveur lit à l'exécution", () => {
    // `join(process.cwd(), "profils-reveal")`, `path.join(process.cwd(),
    // "public", …)` : ce qui est lu sur le disque du serveur doit y être.
    const lus = new Set(
      ["app", "components", "lib"]
        .flatMap((d) => sources(join(RACINE, d)))
        .flatMap((f) => [...readFileSync(f, "utf8").matchAll(/join\(\s*process\.cwd\(\),\s*"([^"]+)"/g)].map((m) => m[1])),
    );
    assert.ok(lus.size > 0, "aucune lecture sur disque trouvée : le motif ne voit plus rien");
    for (const dossier of lus) assert.ok(GARDES.includes(dossier), `${dossier} est lu à l'exécution, et ne partirait pas`);
  });

  it("ne garde que des chemins qui existent", () => {
    for (const chemin of GARDES) assert.ok(existsSync(join(RACINE, chemin)), `${chemin} n'existe pas : une faute de frappe ?`);
  });
});
