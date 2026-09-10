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
