import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { makeDemoIdentity } from "@/lib/auth/demo";
import { useTestDb } from "@/lib/test-support/db";
import { compterRetoursATraiter, envoyerRetour, listerRetours, marquerRetour, pseudoDuRetour } from "@/lib/retours/retours";

let cleanup: () => void;
before(async () => ({ cleanup } = await useTestDb()));
after(() => cleanup());

const humain = { piege: "", ecouleMs: 20_000 };
const base = { username: null, pseudo: "Camille", message: "Le bouton Jouer est trop petit sur téléphone.", page: "/jouer", langue: "fr", version: "0.99.5", adresse: null, garde: humain };

describe("les retours des joueurs", () => {
  it("se signent du pseudo de la session, jamais de l'identité d'invité ni du pseudo tapé", () => {
    assert.equal(pseudoDuRetour(makeDemoIdentity("Léa"), "Autre"), "Léa");
    assert.equal(pseudoDuRetour("pierre", "Autre"), "pierre");
    assert.equal(pseudoDuRetour(null, "  Sam|:  "), "Sam");
    assert.equal(pseudoDuRetour(null, 42), null);
  });

  it("refusent un message vide, trop long, ou sans pseudo", async () => {
    assert.deepEqual(await envoyerRetour({ ...base, message: "  " }), { ok: false, erreur: "vide" });
    // Une phrase au moins : « c'est nul » ne dit rien qu'on puisse corriger.
    assert.deepEqual(await envoyerRetour({ ...base, message: "  c'est    nul   " }), { ok: false, erreur: "vide" });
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

  it("répondent « ok » aux robots sans rien écrire : champ piège rempli, ou envoi trop rapide", async () => {
    const avant = (await listerRetours(false)).length;
    for (const garde of [{ piege: "http://spam.example", ecouleMs: 20_000 }, { piege: "", ecouleMs: 400 }, undefined]) {
      assert.deepEqual(await envoyerRetour({ ...base, garde }), { ok: true });
    }
    assert.equal((await listerRetours(false)).length, avant);
  });

  it("sonnent sur Discord quand le webhook est posé, sans le pseudo, et pas pour un robot", async () => {
    const envois: string[] = [];
    const fetchAvant = globalThis.fetch;
    process.env.ALERTE_DISCORD_WEBHOOK = "https://discord.example/webhook";
    globalThis.fetch = (async (_url: unknown, init?: { body?: string }) => {
      envois.push(JSON.parse(init?.body ?? "{}").content);
      return new Response(null, { status: 204 });
    }) as typeof fetch;
    try {
      await envoyerRetour({ ...base, garde: { piege: "x", ecouleMs: 20_000 } });
      assert.equal(envois.length, 0, "un robot a sonné");
      await envoyerRetour({ ...base, message: "La musique ne se coupe pas." });
      assert.equal(envois.length, 1, "le retour n'a pas sonné");
      assert.match(envois[0], /Nouveau retour\*\* — 1 à traiter/);
      assert.match(envois[0], /La musique ne se coupe pas/);
      assert.doesNotMatch(envois[0], /Camille/);
      await envoyerRetour({ ...base, message: "Un deuxième dans l'heure." });
      assert.equal(envois.length, 1, "deux alertes dans l'heure");
    } finally {
      globalThis.fetch = fetchAvant;
      delete process.env.ALERTE_DISCORD_WEBHOOK;
    }
  });

  it("se limitent par adresse", async () => {
    const resultats = [];
    for (let i = 0; i < 11; i++) resultats.push((await envoyerRetour({ ...base, adresse: "203.0.113.9" })).ok);
    assert.deepEqual(resultats, [...Array(10).fill(true), false]);
  });
});
