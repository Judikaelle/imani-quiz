import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CHANGELOG } from "@/lib/changelog";

const SOURCE = readFileSync(join(import.meta.dirname, "..", "lib", "changelog-texte.tsx"), "utf8");

describe("le gras du journal", () => {
  it("ne laisse aucune marque dépareillée", () => {
    // Une marque orpheline afficherait « ** » en clair au milieu d'une phrase,
    // et le reste du paragraphe en gras jusqu'à la fin.
    for (const r of CHANGELOG) {
      for (const e of r.entries) {
        const marques = e.text.split("**").length - 1;
        assert.equal(marques % 2, 0, `marque dépareillée dans « ${e.text.slice(0, 60)}… »`);
      }
    }
  });

  it("met en gras chaque entrée, sans en oublier", () => {
    // Une entrée sans relief se lit comme un mur : c'est précisément ce qu'on
    // corrige. La vérification est structurelle, elle ne juge pas du choix.
    const sans = CHANGELOG.flatMap((r) => r.entries).filter((e) => !e.text.includes("**"));
    assert.deepEqual(
      sans.map((e) => e.text.slice(0, 70)),
      [],
      "des entrées n'ont aucun passage mis en valeur",
    );
  });

  it("n'emphase pas des paragraphes entiers", () => {
    // Tout mettre en gras revient à ne rien mettre en gras.
    for (const r of CHANGELOG) {
      for (const e of r.entries) {
        const gras = e.text.split("**").filter((_, i) => i % 2 === 1).join("").length;
        const total = e.text.replace(/\*\*/g, "").length;
        assert.ok(gras / total < 0.6, `presque tout est en gras dans « ${e.text.slice(0, 60)}… »`);
      }
    }
  });

  it("rend le gras en blanc, pas seulement en épais", () => {
    // Sur ce fond, le texte courant est déjà grisé : l'épaisseur seule ne
    // suffit pas à faire ressortir quoi que ce soit.
    assert.match(SOURCE, /font-black text-foreground/);
  });
});
