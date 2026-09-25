import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cheminDeRetour } from "./retour";

describe("cheminDeRetour — où la connexion renvoie", () => {
  it("garde un chemin du site, avec sa requête", () => {
    assert.equal(cheminDeRetour("/duel/abc?debug=1"), "/duel/abc?debug=1");
    assert.equal(cheminDeRetour("/"), "/");
  });

  it("ramène à l'accueil sans adresse, ou avec une adresse complète", () => {
    assert.equal(cheminDeRetour(undefined), "/");
    assert.equal(cheminDeRetour(""), "/");
    assert.equal(cheminDeRetour("https://autre-site.fr"), "/");
  });

  it("refuse une adresse sans protocole, qui sortirait du site", () => {
    assert.equal(cheminDeRetour("//autre-site.fr"), "/");
    assert.equal(cheminDeRetour("/\\autre-site.fr"), "/");
    assert.equal(cheminDeRetour("/\t/autre-site.fr"), "/");
  });
});
