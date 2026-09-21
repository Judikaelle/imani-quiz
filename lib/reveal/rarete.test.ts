import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RARETES, estUnChoixDeRarete, rareteDe, rareteDuSticker, tirage } from "./rarete";
import { fusionner, REGLAGE_DEFAUT } from "./reglage";

describe("la rareté d'un sticker", () => {
  it("les chances font un tout", () => {
    const somme = RARETES.reduce((n, r) => n + r.chance, 0);
    assert.ok(Math.abs(somme - 1) < 1e-9, `les chances font ${somme}, pas 1`);
  });

  it("sort la même rareté pour la même graine — les deux écrans voient le même sticker", () => {
    for (let i = 0; i < 200; i++) {
      const graine = `question-${i}:Pari perdu`;
      assert.equal(rareteDe(graine), rareteDe(graine));
    }
  });

  it("tombe dans [0, 1)", () => {
    for (let i = 0; i < 2000; i++) {
      const x = tirage(`q${i}`);
      assert.ok(x >= 0 && x < 1, `${x} hors de [0, 1)`);
    }
  });

  it("respecte les chances annoncées, sur des graines comme celles du jeu", () => {
    // Des graines voisines — même titre, questions qui se suivent — sont
    // exactement le cas où un hachage mal brassé ferait sortir des séries.
    const n = 40_000;
    const compte = new Map<string, number>();
    for (let i = 0; i < n; i++) {
      const r = rareteDe(`7f3a${i.toString(16).padStart(6, "0")}-duel:Pari perdu`);
      compte.set(r, (compte.get(r) ?? 0) + 1);
    }
    for (const r of RARETES) {
      const part = (compte.get(r.id) ?? 0) / n;
      assert.ok(Math.abs(part - r.chance) < 0.012, `${r.id} sort ${(part * 100).toFixed(1)} % au lieu de ${r.chance * 100} %`);
    }
  });

  it("le Banc peut forcer une rareté, et « aléatoire » rend le tirage", () => {
    assert.equal(rareteDuSticker("legendaire", "x"), "legendaire");
    assert.equal(rareteDuSticker("aleatoire", "x"), rareteDe("x"));
    assert.ok(estUnChoixDeRarete("aleatoire"));
    assert.ok(!estUnChoixDeRarete("mythique"));
  });
});

describe("fusionner — la rareté des stickers", () => {
  it("un profil d'avant les raretés les tire au hasard", () => {
    assert.equal(fusionner({ stickers: { fenetreMs: 3000 } }).stickers.rarete, "aleatoire");
    assert.equal(REGLAGE_DEFAUT.stickers.rarete, "aleatoire");
  });

  it("garde un choix connu, écarte un inconnu", () => {
    assert.equal(fusionner({ stickers: { rarete: "foil" } }).stickers.rarete, "foil");
    assert.equal(fusionner({ stickers: { rarete: "mythique" } }).stickers.rarete, "aleatoire");
  });
});
