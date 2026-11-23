import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { adresseDeLaBaseDeJeu, exigerUneBaseDeQuestionsDeTricky, exigerUneBaseLocale } from "./cible";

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

  it("ne retombe jamais sur une base de contenu distante — celle des questions, ou celle de Hyphe", () => {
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

describe("la migration de la base de questions", () => {
  // Les questions de culture générale passent à Tricky Quiz, dans une base à
  // lui (docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md).
  // Sa migration doit être permise — et celle de la base de Hyphe, toujours
  // refusée : c'est le même script, et seul le fichier d'environnement dit
  // laquelle il vise.
  const TRICKY = "libsql://tricky-quiz-questions-judikaelle.aws-eu-west-1.turso.io";

  it("passe sur un fichier local, comme avant", () => {
    assert.equal(exigerUneBaseDeQuestionsDeTricky("file:./data/questions.db", "Migration"), "file:./data/questions.db");
  });

  it("passe sur la base de questions de Tricky Quiz, nommément", () => {
    assert.equal(exigerUneBaseDeQuestionsDeTricky(`${TRICKY}?authToken=x`, "Migration"), `${TRICKY}?authToken=x`);
  });

  it("refuse toute autre base distante — celle de Hyphe d'abord", () => {
    assert.throws(() => exigerUneBaseDeQuestionsDeTricky("libsql://pierre-judikaelle.aws-eu-west-1.turso.io", "Migration"), /refusé/);
  });

  it("refuse un nom qui ne fait que ressembler", () => {
    // La comparaison porte sur l'hôte entier : un préfixe, un suffixe ou un
    // sous-domaine ne passent pas.
    assert.throws(() => exigerUneBaseDeQuestionsDeTricky(`${TRICKY}.ailleurs.test`, "Migration"), /refusé/);
    assert.throws(() => exigerUneBaseDeQuestionsDeTricky("libsql://tricky-quiz-questions-judikaelle-bis.aws-eu-west-1.turso.io", "Migration"), /refusé/);
  });

  it("n'affiche jamais le jeton dans son refus", () => {
    assert.throws(
      () => exigerUneBaseDeQuestionsDeTricky("libsql://hyphe.turso.io?authToken=SECRET", "Migration"),
      (e: Error) => !e.message.includes("SECRET"),
    );
  });

  it("refuse une base absente", () => {
    assert.throws(() => exigerUneBaseDeQuestionsDeTricky(undefined, "Migration"), /n'est pas déclarée/);
  });
});
