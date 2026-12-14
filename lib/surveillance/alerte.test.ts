import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { contenuDeLAlerte, doitAlerter, ECART_DES_ALERTES_MS } from "./alerte";

/**
 * L'alerte Discord d'une panne du serveur.
 *
 * Le journal des erreurs (Debug › Système) suppose qu'on aille le lire. La
 * même panne, sur la même route, ne doit pas pour autant sonner à chaque
 * requête : une boucle en sonnerait mille.
 */
describe("l'alerte d'une panne", () => {
  it("sonne la première fois, puis se tait une heure pour la même panne", () => {
    const vues = new Map<string, number>();
    assert.equal(doitAlerter("GET /multi|boum", 0, vues), true);
    assert.equal(doitAlerter("GET /multi|boum", 60_000, vues), false);
    assert.equal(doitAlerter("GET /multi|boum", ECART_DES_ALERTES_MS + 1, vues), true);
  });

  it("sonne pour une autre panne pendant que la première se tait", () => {
    const vues = new Map<string, number>();
    doitAlerter("GET /multi|boum", 0, vues);
    assert.equal(doitAlerter("GET /royale|autre", 1_000, vues), true);
  });

  it("ne garde pas une table sans fin", () => {
    const vues = new Map<string, number>();
    for (let k = 0; k < 500; k++) doitAlerter(`panne ${k}`, k, vues);
    doitAlerter("encore une", ECART_DES_ALERTES_MS * 2, vues);
    assert.ok(vues.size < 300, `${vues.size}`);
  });

  it("dit où, quoi et la réf., sans le nom de qui jouait", () => {
    const c = contenuDeLAlerte({ username: "demo:Lea|abc123", ou: "serveur · GET /multi/x", message: "Ça a lâché", digest: "12345" }, "0.92.2");
    assert.match(c, /GET \/multi\/x/);
    assert.match(c, /Ça a lâché/);
    assert.match(c, /12345/);
    assert.match(c, /0\.92\.2/);
    assert.doesNotMatch(c, /Lea/);
    assert.ok(c.length <= 1_900, "Discord refuse au-delà de 2 000 caractères");
  });
});

describe("l'alerte d'un retour ou d'un signalement", () => {
  it("dit le genre, ce qui reste à traiter, l'extrait et l'onglet", async () => {
    const { contenuDuNouveau } = await import("./alerte");
    const s = contenuDuNouveau("signalement", 4, "La date   est fausse :\n1789, pas 1788.");
    assert.equal(s, "🚩 **Question signalée** — 4 à traiter\n> La date est fausse : 1789, pas 1788.\nDebug › Boîte de réception.");
  });
});
