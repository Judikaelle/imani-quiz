import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ANCRE_SOUTIEN, destinationDuSoutien } from "./a-propos";

describe("le bouton « Soutenir »", () => {
  it("mène à la carte qui l'annonce tant que la page de soutien n'existe pas", () => {
    assert.deepEqual(destinationDuSoutien(null), { href: `/a-propos#${ANCRE_SOUTIEN}`, externe: false });
  });

  it("mène droit à la page de soutien dès qu'elle est renseignée", () => {
    assert.deepEqual(destinationDuSoutien("https://www.patreon.com/exemple"), {
      href: "https://www.patreon.com/exemple",
      externe: true,
    });
  });
});
