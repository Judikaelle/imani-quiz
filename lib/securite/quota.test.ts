import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { CREATIONS_PAR_ADRESSE, CREATIONS_PAR_IDENTITE } from "./limites";
import { refusDeCreation } from "./quota";

/** Le code que les écrans mettent en phrase : jamais une phrase, qui ne saurait être dans la langue de chaque joueur. */
const TROP_DE_CREATIONS = "trop-de-creations";

/**
 * Le quota de créations d'un compte de démonstration.
 *
 * Le mot de passe de démonstration suffisait à créer des royales à
 * quarante-neuf bots en boucle — cinquante et une lignes par appel.
 */
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

describe("refusDeCreation", () => {
  it("refuse une identité de démonstration au-delà de son quota", async () => {
    await db.delete(tentative).run();
    const moi = "demo:Lea|aaa111";
    for (let i = 0; i < CREATIONS_PAR_IDENTITE.max; i++) assert.equal(await refusDeCreation(moi, null), null);
    assert.equal(await refusDeCreation(moi, null), TROP_DE_CREATIONS);
  });

  it("refuse une adresse au-delà du sien, quelle que soit l'identité", async () => {
    // Une identité de démonstration naît à chaque connexion : la limite par
    // nom se contournait en se reconnectant.
    await db.delete(tentative).run();
    const adresse = "203.0.113.40";
    for (let i = 0; i < CREATIONS_PAR_ADRESSE.max; i++) {
      assert.equal(await refusDeCreation(`demo:Invite${i}|${String(i).padStart(6, "0")}`, adresse), null);
    }
    assert.equal(await refusDeCreation("demo:Nouvelle|ffffff", adresse), TROP_DE_CREATIONS);
  });

  it("ne limite jamais un administrateur", async () => {
    // Les parcours créent des dizaines de parties à la minute sous son nom.
    await db.delete(tentative).run();
    for (let i = 0; i < CREATIONS_PAR_IDENTITE.max + 5; i++) assert.equal(await refusDeCreation("pierre", "203.0.113.41"), null);
  });

  it("limite un joueur inscrit comme une identité de démonstration", async () => {
    // L'exemption allait à tout compte nommé. Avec l'inscription libre, chaque
    // inscrit aurait pu lancer des royales à quarante-neuf bots en boucle et
    // épuiser la base pour tout le monde.
    await db.delete(tentative).run();
    for (let i = 0; i < CREATIONS_PAR_IDENTITE.max; i++) assert.equal(await refusDeCreation("lea", null), null);
    assert.equal(await refusDeCreation("lea", null), TROP_DE_CREATIONS);
  });
});
