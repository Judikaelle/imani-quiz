import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { it } from "node:test";

/** Les fichiers du dépôt que ce module charge dès son import — ni les types, ni les `import()` à la demande. */
function importsDe(fichier: string): string[] {
  const source = readFileSync(fichier, "utf8");
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?"([^"]+)"/gm)].flatMap(([, cible]) => {
    const base = cible.startsWith("@/") ? cible.slice(2) : cible.startsWith(".") ? join(dirname(fichier), cible) : null;
    return base === null ? [] : [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].filter((f) => /\.tsx?$/.test(f) && existsSync(f)).slice(0, 1);
  });
}

/** Le chemin d'imports qui mène d'un fichier à un autre, ou rien. */
function cheminVers(depart: string, cible: string): string[] | null {
  const vus = new Map<string, string | null>([[depart, null]]);
  for (const f of vus.keys()) {
    if (f === cible) {
      const chemin = [f];
      for (let p = vus.get(f); p; p = vus.get(p)) chemin.unshift(p);
      return chemin;
    }
    // Un composant client ne s'exécute au serveur que si la page le montre.
    if (f !== depart && /^\s*"use client"/.test(readFileSync(f, "utf8"))) continue;
    for (const i of importsDe(f)) if (!vus.has(i)) vus.set(i, f);
  }
  return null;
}

it("l'administration ne charge pas le catalogue des dessins à son réveil", () => {
  const catalogue = "lib/dessins/catalogue.ts";
  assert.equal(cheminVers("app/debug/page.tsx", catalogue)?.join(" → "), undefined);
  // Et la fouille sait trouver : l'onglet Contenu, lui, le charge bien.
  assert.ok(cheminVers("components/debug/contenu.ts", catalogue));
});
