import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { HAUTEUR_DANS_LA_PILE_PX, placeDansLaPile } from "./pile";

/** Un sticker du projecteur, à sa taille de mise en page. */
const STICKER = { largeur: 230, hauteur: 86 };

describe("la pile des stickers détachés", () => {
  it("ramène un sticker à la hauteur de la barre, quelle que soit sa taille", () => {
    const { echelle } = placeDansLaPile(STICKER, 0, 600);
    assert.ok(STICKER.hauteur * echelle <= HAUTEUR_DANS_LA_PILE_PX + 1e-9);
    assert.ok(STICKER.hauteur * echelle >= HAUTEUR_DANS_LA_PILE_PX - 1e-9);
  });

  it("le rétrécit encore quand la bande libre est étroite, comme sur un téléphone", () => {
    for (const bande of [120, 70, 20]) {
      for (let profondeur = 0; profondeur < 4; profondeur++) {
        const p = placeDansLaPile(STICKER, profondeur, bande);
        // Décalé compris, il tient dans la bande (au moins la largeur minimale).
        assert.ok(STICKER.largeur * p.echelle + 2 * Math.abs(p.decalage) <= Math.max(48, bande) + 1e-9, `${bande} px, profondeur ${profondeur}`);
      }
    }
  });

  it("étale les précédents de part et d'autre du dessus, qui reste droit et au centre", () => {
    assert.deepEqual(
      [0, 1, 2, 3].map((k) => placeDansLaPile(STICKER, k, 600).decalage),
      [0, -10, 10, -18],
    );
    assert.equal(placeDansLaPile(STICKER, 0, 600).rotation, 0);
  });

  it("ne l'agrandit jamais", () => {
    assert.equal(placeDansLaPile({ largeur: 20, hauteur: 10 }, 0, 600).echelle, 1);
  });
});
