import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fichiersDeLaBaseDeParcours } from "@/lib/depot/vider-e2e";

describe("la remise à zéro des bases de parcours", () => {
  it("efface la base et ce que SQLite écrit à côté", () => {
    assert.deepEqual(fichiersDeLaBaseDeParcours("file:./data/e2e-duel.db"), [
      "./data/e2e-duel.db",
      "./data/e2e-duel.db-wal",
      "./data/e2e-duel.db-shm",
      "./data/e2e-duel.db-journal",
    ]);
  });

  it("ne fait rien sans base déclarée", () => {
    assert.deepEqual(fichiersDeLaBaseDeParcours(undefined), []);
    assert.deepEqual(fichiersDeLaBaseDeParcours(""), []);
  });

  it("refuse une base distante", () => {
    assert.throws(() => fichiersDeLaBaseDeParcours("libsql://jeu-exemple.turso.io?authToken=secret"), (e: Error) => {
      assert.match(e.message, /distante/);
      assert.doesNotMatch(e.message, /secret/, "le jeton s'affichait dans le message");
      return true;
    });
  });

  it("refuse un fichier qui n'est pas une base de parcours", () => {
    // La base de développement, par exemple, qu'une variable du shell aurait
    // pu désigner.
    assert.throws(() => fichiersDeLaBaseDeParcours("file:./data/duel.db"), /pas une base de parcours/);
    assert.throws(() => fichiersDeLaBaseDeParcours("file:./data/e2e-duel.db.bak"), /pas une base de parcours/);
  });
});
