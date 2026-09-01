import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DELAI_MAX_MS, DELAI_NORMAL_MS, delaiApres, estHorsLigne } from "@/lib/reseau/sondage";

describe("le rythme du sondage", () => {
  it("garde son rythme tant que le serveur répond", () => {
    assert.equal(delaiApres(0), DELAI_NORMAL_MS);
  });

  it("ralentit à chaque échec, plutôt que de marteler", () => {
    assert.ok(delaiApres(1) > delaiApres(0));
    assert.ok(delaiApres(2) > delaiApres(1));
  });

  it("s'arrête de ralentir à un plafond — on ne renonce jamais tout à fait", () => {
    assert.equal(delaiApres(30), DELAI_MAX_MS);
    for (let n = 0; n < 40; n++) assert.ok(delaiApres(n) <= DELAI_MAX_MS, `${n} échecs`);
  });

  it("traite un compte négatif comme un succès", () => {
    assert.equal(delaiApres(-3), DELAI_NORMAL_MS);
  });
});

describe("quand on le dit au joueur", () => {
  it("ne dit rien d'un hoquet isolé", () => {
    // Une bannière qui clignote à chaque paquet perdu apprend à ne plus la
    // regarder — et c'est justement quand elle compte qu'on l'ignorerait.
    assert.equal(estHorsLigne(0), false);
    assert.equal(estHorsLigne(1), false);
  });

  it("le dit quand ça dure", () => {
    assert.equal(estHorsLigne(2), true);
    assert.equal(estHorsLigne(9), true);
  });
});
