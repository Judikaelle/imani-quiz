import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { ecrireSauvegarde, nomDeSauvegarde } from "@/lib/depot/sauvegarde";

describe("la sauvegarde de la base de jeu", () => {
  it("deux sauvegardes du même jour ne portent pas le même nom", () => {
    // Le nom ne portait que le jour : relancer la sauvegarde après une
    // migration ratée remplaçait la copie saine du matin par la base abîmée.
    const url = "libsql://jeu-pierre.turso.io";
    assert.notEqual(
      nomDeSauvegarde(url, new Date("2026-10-04T06:00:00Z")),
      nomDeSauvegarde(url, new Date("2026-10-04T18:30:00Z")),
    );
  });

  it("dit dans son nom quelle base a été lue", () => {
    // Prise avec le mauvais fichier d'environnement, une sauvegarde de la base
    // locale ressemblait trait pour trait à celle de la production.
    const quand = new Date("2026-10-04T06:00:00Z");
    assert.equal(nomDeSauvegarde("libsql://jeu-pierre.turso.io", quand), "duel-jeu-pierre.turso.io-2026-10-04T06-00-00Z.sql");
    assert.equal(nomDeSauvegarde("file:./data/duel.db", quand), "duel-locale-2026-10-04T06-00-00Z.sql");
  });

  it("ne remplace jamais une sauvegarde existante", () => {
    const dossier = mkdtempSync(join(tmpdir(), "sauvegarde-"));
    try {
      const chemin = join(dossier, "duel.sql");
      ecrireSauvegarde(chemin, "la copie saine");
      assert.throws(() => ecrireSauvegarde(chemin, "la base abîmée"), { code: "EEXIST" });
      assert.equal(readFileSync(chemin, "utf8"), "la copie saine");
    } finally {
      rmSync(dossier, { recursive: true, force: true });
    }
  });
});
