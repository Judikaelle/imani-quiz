import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { hashPassword } from "@/lib/auth/session";
import { verifierConnexion } from "@/lib/auth/connexion";
import { CONNEXIONS_PAR_ADRESSE, CREATIONS_PAR_IDENTITE } from "./limites";
import { refusDeCreation } from "./quota";

/**
 * Les limites face à une rafale : des appels SIMULTANÉS.
 *
 * Elles lisaient le compteur, puis n'écrivaient l'essai que plus loin : tous
 * les appels d'une rafale lisaient le même compte, sous la limite, et
 * passaient tous. Deux cents connexions lancées ensemble essayaient deux cents
 * mots de passe au lieu de dix (audit du 1er décembre 2026).
 */
const BON = "le-bon-mot-de-passe";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  process.env.AUTH_USERS = JSON.stringify([{ username: "pierre", passwordHash: hashPassword(BON), dbUrl: "", dbToken: "" }]);
});
after(() => cleanup());

describe("une rafale d'appels simultanés", () => {
  it("ne crée pas plus de parties que le quota n'en admet", async () => {
    await db.delete(tentative).run();
    const verdicts = await Promise.all(Array.from({ length: 30 }, () => refusDeCreation("demo:Rafale|rrr000", null)));
    assert.equal(verdicts.filter((v) => v === null).length, CREATIONS_PAR_IDENTITE.max);
  });

  it("n'essaie pas plus de mots de passe que la limite n'en admet", async () => {
    await db.delete(tentative).run();
    const verdicts = await Promise.all(
      Array.from({ length: 30 }, (_, k) => verifierConnexion({ identifiant: "pierre", motDePasse: `faux-${k}`, adresse: "203.0.113.90" })),
    );
    const essayes = verdicts.filter((v) => !v.ok && v.erreur === "identifiants-incorrects").length;
    assert.equal(essayes, CONNEXIONS_PAR_ADRESSE.max, `${essayes} mots de passe essayés`);
  });

  it("ne compte pas une connexion réussie contre qui se connecte", async () => {
    await db.delete(tentative).run();
    for (let k = 0; k < CONNEXIONS_PAR_ADRESSE.max + 3; k++) {
      const v = await verifierConnexion({ identifiant: "pierre", motDePasse: BON, adresse: "203.0.113.91" });
      assert.equal(v.ok, true, `connexion ${k + 1}`);
    }
  });
});
