import { before, describe, it } from "node:test";
import assert from "node:assert/strict";

/**
 * Qui le roster reconnaît, et sous quelle forme.
 *
 * Il n'y a pas d'inscription : deux comptes écrits en toutes lettres dans une
 * variable d'environnement, en minuscules. Une personne, elle, tape son
 * prénom comme elle l'écrit — « Tony » avec sa majuscule — et se voyait
 * répondre « Identifiant ou mot de passe incorrect », ce qui envoie chercher
 * l'erreur du côté du mot de passe.
 *
 * L'identifiant retrouvé doit rester celui du roster, et non celui qui a été
 * tapé : c'est lui qui nomme le joueur dans toutes les parties enregistrées.
 * Ouvrir une session sous « Tony » couperait son historique en deux.
 */
before(() => {
  process.env.AUTH_USERS = JSON.stringify([
    { username: "pierre", passwordHash: "aa:bb", dbUrl: "", dbToken: "" },
    { username: "tony", passwordHash: "cc:dd", dbUrl: "", dbToken: "" },
  ]);
});

describe("findUser", () => {
  it("retrouve un compte écrit exactement", async () => {
    const { findUser } = await import("./session");
    assert.equal(findUser("tony")?.username, "tony");
  });

  it("retrouve un compte malgré la casse, et rend l'identifiant du roster", async () => {
    const { findUser } = await import("./session");
    assert.equal(findUser("Tony")?.username, "tony");
    assert.equal(findUser("PIERRE")?.username, "pierre");
  });

  it("pardonne les espaces d'un copier-coller", async () => {
    const { findUser } = await import("./session");
    assert.equal(findUser(" tony ")?.username, "tony");
  });

  it("ne reconnaît personne d'autre", async () => {
    // La souplesse s'arrête à la forme : elle n'ouvre aucun compte de plus.
    const { findUser } = await import("./session");
    assert.equal(findUser("tonyy"), undefined);
    assert.equal(findUser("ton"), undefined);
    assert.equal(findUser(""), undefined);
  });
});

describe("une session", () => {
  const roster = (comptes: { username: string; version?: number }[]) => {
    process.env.AUTH_USERS = JSON.stringify(comptes.map((c) => ({ passwordHash: "aa:bb", dbUrl: "", dbToken: "", ...c })));
  };

  before(() => {
    process.env.AUTH_SECRET = "secret-de-test-des-sessions";
  });

  it("tombe quand son compte quitte le roster", async () => {
    // Seules la signature et l'échéance comptaient : retirer un compte laissait
    // ses cookies valables quatre-vingt-dix jours.
    const { createSessionToken, verifySessionToken } = await import("./session");
    roster([{ username: "pierre" }, { username: "tony" }]);
    const jeton = createSessionToken("tony");
    assert.equal(verifySessionToken(jeton)?.username, "tony");
    roster([{ username: "pierre" }]);
    assert.equal(verifySessionToken(jeton), null);
  });

  it("tombe quand la version de son compte monte — et seulement la sienne", async () => {
    const { createSessionToken, verifySessionToken } = await import("./session");
    roster([{ username: "pierre" }, { username: "tony" }]);
    const pierre = createSessionToken("pierre");
    const tony = createSessionToken("tony");
    roster([{ username: "pierre" }, { username: "tony", version: 1 }]);
    assert.equal(verifySessionToken(tony), null);
    assert.equal(verifySessionToken(pierre)?.username, "pierre");
  });

  it("d'invité dépend du compte de démonstration", async () => {
    const { createSessionToken, verifySessionToken } = await import("./session");
    roster([{ username: "pierre" }, { username: "demo" }]);
    const invite = createSessionToken("demo:Lea|aaa111");
    assert.equal(verifySessionToken(invite)?.username, "demo:Lea|aaa111");
    roster([{ username: "pierre" }]);
    assert.equal(verifySessionToken(invite), null, "retirer « demo » ne coupait pas les invités déjà entrés");
  });

  it("d'invité dure un mois, prolongé une fois par jour au plus", async () => {
    const { createSessionToken, verifySessionToken, sessionAProlonger } = await import("./session");
    roster([{ username: "pierre" }, { username: "demo" }]);
    const avant = Date.now();
    const invite = verifySessionToken(createSessionToken("demo:Lea|aaa111"))!;
    const jour = 24 * 3600_000;
    assert.ok(invite.exp - avant > 29 * jour, "une session d'invité vit moins d'un mois");
    assert.ok(invite.exp - avant <= 30 * jour + 1_000, "une session d'invité vit plus d'un mois");
    assert.equal(sessionAProlonger(invite, avant), false, "prolongée à chaque requête");
    assert.equal(sessionAProlonger(invite, avant + 2 * jour), true, "pas prolongée au retour deux jours après");
    assert.equal(sessionAProlonger(verifySessionToken(createSessionToken("pierre"))!, avant + 60 * jour), false);
    assert.ok(verifySessionToken(createSessionToken("pierre"))!.exp - avant > 80 * 24 * 3600_000);
  });

  it("émise avant les versions reste bonne", async () => {
    // Les cookies déjà posés n'ont pas de version : ils valent 0, comme un
    // compte qui n'en déclare pas. Personne n'est déconnecté par la mise à jour.
    const { verifySessionToken } = await import("./session");
    roster([{ username: "pierre" }]);
    const { createHmac } = await import("node:crypto");
    const corps = Buffer.from(JSON.stringify({ username: "pierre", exp: Date.now() + 3600_000 })).toString("base64url");
    const signature = createHmac("sha256", process.env.AUTH_SECRET!).update(corps).digest("hex");
    assert.equal(verifySessionToken(`${corps}.${signature}`)?.username, "pierre");
  });
});
