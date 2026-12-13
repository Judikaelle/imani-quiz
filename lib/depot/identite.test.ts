import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ADRESSES_CONNUES, adressesInconnues, messageDuRefus } from "@/lib/depot/identite";

describe("l'adresse qui signe un commit", () => {
  it("laisse passer celles que le dépôt connaît", () => {
    assert.deepEqual(adressesInconnues([...ADRESSES_CONNUES]), []);
  });

  it("démasque celle qui a bloqué le déploiement", () => {
    // Le cas réel : une adresse voisine, d'un caractère près, qu'aucun compte
    // GitHub ne porte. Huit commits sont partis avec, et rien ne l'a dit.
    // Une adresse personnelle est désormais refusée, même juste.
    assert.deepEqual(adressesInconnues(["pierre@ailleurs.test"]), ["pierre@ailleurs.test"]);
  });

  it("ne la nomme qu'une fois, même sur huit commits", () => {
    const huit = Array.from({ length: 8 }, () => "pierre@ailleurs.test");
    assert.deepEqual(adressesInconnues(huit), ["pierre@ailleurs.test"]);
  });

  it("ignore la casse et les espaces, que git laisse traîner", () => {
    assert.deepEqual(adressesInconnues([" 42570219+JUDIKAELLE@users.noreply.github.com ", ""]), []);
  });

  it("ne retient que l'inconnue quand les deux se mêlent", () => {
    assert.deepEqual(
      adressesInconnues(["280018317+BiasedMonkey@users.noreply.github.com", "quelquun@ailleurs.test", "42570219+Judikaelle@users.noreply.github.com"]),
      ["quelquun@ailleurs.test"],
    );
  });
});

describe("le message du refus", () => {
  it("nomme l'adresse et donne le geste qui répare", () => {
    const m = messageDuRefus(["pierre@ailleurs.test"]);
    assert.match(m, /pierre@ailleurs\.test/);
    assert.match(m, /git config user\.email/);
    assert.match(m, /--amend --reset-author/);
  });

  it("accorde son verbe au nombre d'adresses", () => {
    assert.match(messageDuRefus(["a@b.test"]), /cette adresse n'est associée/);
    assert.match(messageDuRefus(["a@b.test", "c@d.test"]), /ces adresses ne sont associées/);
  });
});
