import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adresseDeLaBaseDeJeu, exigerUneBaseLocale } from "./cible";

describe("la base de jeu", () => {
  it("est celle qu'on déclare", () => {
    assert.equal(
      adresseDeLaBaseDeJeu({ TURSO_DUEL_DATABASE_URL: "libsql://jeu.turso.io", TURSO_DATABASE_URL: "libsql://hyphe.turso.io" }),
      "libsql://jeu.turso.io",
    );
  });

  it("retombe sur un fichier de contenu local : le démarrage rapide n'en déclare qu'un", () => {
    assert.equal(adresseDeLaBaseDeJeu({ TURSO_DATABASE_URL: "file:./data/tout.db" }), "file:./data/tout.db");
    // Vide compte comme absent : c'est ce qu'écrit un .env copié du gabarit.
    assert.equal(adresseDeLaBaseDeJeu({ TURSO_DUEL_DATABASE_URL: "", TURSO_DATABASE_URL: "file:./data/tout.db" }), "file:./data/tout.db");
  });

  it("ne retombe jamais sur la base de contenu distante, qui est celle de Hyphe", () => {
    assert.throws(
      () => adresseDeLaBaseDeJeu({ TURSO_DUEL_DATABASE_URL: "", TURSO_DATABASE_URL: "libsql://hyphe.turso.io" }),
      /TURSO_DUEL_DATABASE_URL n'est pas déclarée, et la base de contenu est distante/,
    );
  });

  it("laisse l'appelant dire ce qui manque quand rien n'est déclaré", () => {
    assert.equal(adresseDeLaBaseDeJeu({}), null);
  });
});

describe("une opération réservée au local", () => {
  it("passe sur un fichier", () => {
    assert.equal(exigerUneBaseLocale("file:./data/e2e-contenu.db", "Essai"), "file:./data/e2e-contenu.db");
  });

  it("refuse une base distante, sans afficher de jeton", () => {
    assert.throws(
      () => exigerUneBaseLocale("libsql://hyphe.turso.io?authToken=secret", "Essai"),
      (e: Error) => /refusé sur une base distante/.test(e.message) && !e.message.includes("secret"),
    );
  });

  it("refuse une base absente", () => {
    assert.throws(() => exigerUneBaseLocale(undefined, "Essai"), /TURSO_DATABASE_URL n'est pas déclarée/);
  });
});
