import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { verifierConnexion } from "./connexion";
import { hashPassword } from "./session";

/**
 * La connexion, avant le cookie : qui passe, et à partir de quand on refuse.
 *
 * Elle vérifiait un mot de passe à chaque appel, sans compteur ni délai, sur
 * la seule adresse ouverte sans session — et les noms des comptes s'affichent
 * en jeu. Un dictionnaire ne coûtait qu'un scrypt par essai.
 */
const BON = "le-bon-mot-de-passe";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  process.env.AUTH_USERS = JSON.stringify([
    { username: "pierre", passwordHash: hashPassword(BON), dbUrl: "", dbToken: "" },
    { username: "tony", passwordHash: hashPassword(BON), dbUrl: "", dbToken: "" },
    { username: "demo", passwordHash: hashPassword(BON), dbUrl: "", dbToken: "" },
  ]);
});
after(() => cleanup());

const viderLesTentatives = () => db.delete(tentative).run();

describe("verifierConnexion", () => {
  it("laisse passer le bon mot de passe", async () => {
    await viderLesTentatives();
    const v = await verifierConnexion({ identifiant: "pierre", motDePasse: BON, adresse: "203.0.113.7" });
    assert.equal(v.ok, true);
  });

  it("refuse le onzième essai d'une adresse, même avec le bon mot de passe", async () => {
    await viderLesTentatives();
    const adresse = "203.0.113.8";
    for (let i = 0; i < 10; i++) {
      const v = await verifierConnexion({ identifiant: "tony", motDePasse: `essai-${i}`, adresse });
      assert.deepEqual(v, { ok: false, erreur: "identifiants-incorrects" });
    }
    assert.deepEqual(await verifierConnexion({ identifiant: "tony", motDePasse: BON, adresse }), { ok: false, erreur: "trop-d-essais" });
    // Une autre adresse n'est pas concernée.
    assert.equal((await verifierConnexion({ identifiant: "tony", motDePasse: BON, adresse: "198.51.100.1" })).ok, true);
  });

  it("compte aussi les essais sur un identifiant qui n'existe pas", async () => {
    // Sans quoi on essaierait les noms à volonté, puis les mots de passe.
    await viderLesTentatives();
    const adresse = "203.0.113.9";
    for (let i = 0; i < 10; i++) await verifierConnexion({ identifiant: `inconnu-${i}`, motDePasse: "x", adresse });
    assert.deepEqual(await verifierConnexion({ identifiant: "pierre", motDePasse: BON, adresse }), { ok: false, erreur: "trop-d-essais" });
  });

  it("ne ferme pas un compte nommé à tous parce qu'un inconnu l'a visé de beaucoup d'adresses", async () => {
    // Ce test gardait l'inverse : trente échecs, d'où qu'ils viennent,
    // bloquaient le compte pour tout le monde — Pierre compris, de chez lui.
    // Décision de Pierre (2 décembre 2026, audit) : la limite vise l'adresse
    // qui essaie ; les dix essais par adresse protègent le mot de passe.
    await viderLesTentatives();
    for (let i = 0; i < 30; i++) {
      await verifierConnexion({ identifiant: "pierre", motDePasse: `essai-${i}`, adresse: `192.0.2.${i}` });
    }
    assert.equal((await verifierConnexion({ identifiant: "pierre", motDePasse: BON, adresse: "192.0.2.200" })).ok, true);
  });

  it("ne bloque pas le compte de démonstration pour tous à cause d'un seul", async () => {
    // Il est partagé : seule l'adresse qui se trompe est retenue.
    await viderLesTentatives();
    for (let i = 0; i < 30; i++) {
      await verifierConnexion({ identifiant: "demo", motDePasse: `essai-${i}`, adresse: `192.0.2.${i}`, prenom: "Léa" });
    }
    const v = await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: "198.51.100.2", prenom: "Noé" });
    assert.equal(v.ok, true);
  });

  it("ne compte rien quand l'adresse est inconnue et le compte de démonstration", async () => {
    // Le poste de développement et les parcours : aucune adresse, des dizaines
    // de connexions à la minute.
    await viderLesTentatives();
    for (let i = 0; i < 12; i++) await verifierConnexion({ identifiant: "demo", motDePasse: "faux", adresse: null, prenom: "Léa" });
    assert.equal((await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: null, prenom: "Léa" })).ok, true);
  });
});

describe("le prénom d'un compte de démonstration", () => {
  it("ne peut pas être celui d'un compte du jeu, quelle que soit sa graphie", async () => {
    // La grille et le classement montraient deux « Pierre », sans moyen de
    // savoir lequel était le développeur.
    await viderLesTentatives();
    for (const prenom of ["PIERRE", "Piérre", " tony "]) {
      const v = await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: null, prenom });
      assert.deepEqual(v, { ok: false, erreur: "pseudo-d-un-compte" }, `« ${prenom} » est passé`);
    }
  });

  it("doit être renseigné", async () => {
    const v = await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: null, prenom: "  " });
    assert.deepEqual(v, { ok: false, erreur: "pseudo-manquant" });
  });

  it("ne peut pas imiter un bot", async () => {
    const v = await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: null, prenom: "🤖 Bip" });
    assert.deepEqual(v, { ok: false, erreur: "pseudo-imite-un-bot" });
  });

  it("reste libre sinon", async () => {
    assert.equal((await verifierConnexion({ identifiant: "demo", motDePasse: BON, adresse: null, prenom: "Pierrette" })).ok, true);
  });
});

describe("verifierInvite — jouer sans compte", () => {
  it("laisse entrer avec un pseudo seul, sans mot de passe", async () => {
    const { verifierInvite } = await import("./connexion");
    assert.deepEqual(verifierInvite("Camille"), { ok: true });
  });

  it("garde les refus du pseudo d'invité", async () => {
    const { verifierInvite } = await import("./connexion");
    assert.deepEqual(verifierInvite("   "), { ok: false, erreur: "pseudo-manquant" });
    assert.deepEqual(verifierInvite("Pierre"), { ok: false, erreur: "pseudo-d-un-compte" });
    assert.deepEqual(verifierInvite("👾 Bip"), { ok: false, erreur: "pseudo-imite-un-bot" });
  });

  it("se ferme quand le compte « demo » quitte le roster", async () => {
    // C'est l'interrupteur : sans lui, la session d'invité posée ne serait de
    // toute façon pas reconnue (compteDeSession), et l'invité tournerait en rond.
    const { verifierInvite } = await import("./connexion");
    const avant = process.env.AUTH_USERS;
    process.env.AUTH_USERS = JSON.stringify(JSON.parse(avant!).filter((u: { username: string }) => u.username !== "demo"));
    try {
      assert.deepEqual(verifierInvite("Camille"), { ok: false, erreur: "invites-fermes" });
    } finally {
      process.env.AUTH_USERS = avant;
    }
  });
});
