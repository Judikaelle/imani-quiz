import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { makeDemoIdentity } from "@/lib/auth/demo";
import { useTestDb } from "@/lib/test-support/db";
import { compterRetoursATraiter, envoyerRetour, listerRetours, marquerRetour, pseudoDuRetour } from "@/lib/retours/retours";

let cleanup: () => void;
before(async () => ({ cleanup } = await useTestDb()));
after(() => cleanup());

const base = { username: null, pseudo: "Camille", message: "Le bouton Jouer est trop petit sur téléphone.", page: "/jouer", langue: "fr", version: "0.99.5", adresse: null };

describe("les retours des joueurs", () => {
  it("se signent du pseudo de la session, jamais de l'identité d'invité ni du pseudo tapé", () => {
    assert.equal(pseudoDuRetour(makeDemoIdentity("Léa"), "Autre"), "Léa");
    assert.equal(pseudoDuRetour("pierre", "Autre"), "pierre");
    assert.equal(pseudoDuRetour(null, "  Sam|:  "), "Sam");
    assert.equal(pseudoDuRetour(null, 42), null);
  });

  it("refusent un message vide, trop long, ou sans pseudo", async () => {
    assert.deepEqual(await envoyerRetour({ ...base, message: "  " }), { ok: false, erreur: "vide" });
    assert.deepEqual(await envoyerRetour({ ...base, message: "x".repeat(2_001) }), { ok: false, erreur: "trop-long" });
    assert.deepEqual(await envoyerRetour({ ...base, pseudo: "" }), { ok: false, erreur: "pseudo" });
  });

  it("s'écrivent, se listent à traiter, puis traités", async () => {
    assert.deepEqual(await envoyerRetour({ ...base, page: "https://ailleurs.example", langue: "xx" }), { ok: true });
    const [r] = await listerRetours(false);
    assert.equal(r.pseudo, "Camille");
    assert.equal(r.page, null, "une page qui n'est pas un chemin du site ne s'écrit pas");
    assert.equal(r.langue, null);
    assert.equal(await compterRetoursATraiter(), 1);
    await marquerRetour(r.id, true);
    assert.equal(await compterRetoursATraiter(), 0);
    assert.equal((await listerRetours(true))[0].id, r.id);
  });

  it("se limitent par adresse", async () => {
    const resultats = [];
    for (let i = 0; i < 11; i++) resultats.push((await envoyerRetour({ ...base, adresse: "203.0.113.9" })).ok);
    assert.deepEqual(resultats, [...Array(10).fill(true), false]);
  });
});
