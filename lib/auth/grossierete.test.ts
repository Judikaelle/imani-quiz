import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estDouteux, estGrossier } from "./grossierete";

describe("les pseudos injurieux", () => {
  it("sont refusés, en français comme en anglais, même déguisés", () => {
    for (const p of ["Connard", "SALOPE", "s a l o p e", "Enculé du 92", "fuck", "sh1t", "Le Con", "pédé", "Gouine", "Hitler88"]) {
      assert.ok(estGrossier(p), p);
    }
  });

  it("laissent passer les pseudos ordinaires qui en contiennent un bout", () => {
    for (const p of ["Léa", "Conan", "Constance", "Scunthorpe", "Cassandra", "Bassiste", "Nicolas", "Putéolan", "Pierre", "Tony", "Chat", "Négroni"]) {
      assert.equal(estGrossier(p), false, p);
    }
  });

  it("se relisent dans Debug, même passés : le filtre ample signale ce que le strict laisse", () => {
    for (const p of ["Conan", "Constance", "Connard", "Pr0utMerdeux"]) assert.ok(estDouteux(p), p);
    for (const p of ["Léa", "Pierre", "Tony", "Chat", "Nicolas"]) assert.equal(estDouteux(p), false, p);
  });

  it("refusent l'entrée sans compte", async () => {
    process.env.AUTH_USERS ??= JSON.stringify([{ username: "demo", passwordHash: "x" }]);
    const { verifierInvite } = await import("./connexion");
    assert.deepEqual(verifierInvite("Connasse"), { ok: false, erreur: "pseudo-grossier" });
    assert.deepEqual(verifierInvite("Camille"), { ok: true });
  });
});
