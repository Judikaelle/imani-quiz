import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getDb, getDuelDb } from "./client";

/**
 * Le repli, sans lequel le découpage serait un big bang.
 *
 * Ce fichier tourne dans son propre processus (node:test isole chaque
 * fichier), et n'y pose délibérément PAS TURSO_DUEL_DATABASE_URL.
 */
before(() => {
  const dir = mkdtempSync(join(tmpdir(), "tricky-quiz-fallback-"));
  process.env.TURSO_DATABASE_URL = `file:${join(dir, "tout.db")}`;
  delete process.env.TURSO_DUEL_DATABASE_URL;
});

describe("sans base de jeu déclarée", () => {
  it("le jeu retombe sur la base de contenu, à l'identique", () => {
    // C'est ce qui permet de livrer la couture avant de déménager les
    // données : tant que la variable n'est pas posée, l'app se comporte
    // exactement comme avant le découpage, et le basculement se fait en
    // réglant un environnement plutôt qu'en déployant.
    assert.equal(getDuelDb(), getDb(), "les deux domaines devraient partager la connexion");
  });

  it("réclame quand même une base de contenu", () => {
    const url = process.env.TURSO_DATABASE_URL;
    delete process.env.TURSO_DATABASE_URL;
    assert.throws(() => getDb(), /TURSO_DATABASE_URL/);
    process.env.TURSO_DATABASE_URL = url;
  });
});
