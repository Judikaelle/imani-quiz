import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { type Carte, coinSaisi, decisionAuLacher, deplacementComplet, pliDe, type Point } from "./pelage";

const CARTE: Carte = { largeur: 400, hauteur: 200, marge: 0 };

/** Applique la matrice CSS `matrix(a, b, c, d, e, f)` à un point. */
const appliquer = ([a, b, c, d, e, f]: number[], p: Point): Point => ({ x: a * p.x + c * p.y + e, y: b * p.x + d * p.y + f });
const proche = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y) < 1e-6;

describe("le décollement d'un sticker", () => {
  it("saisit le coin le plus proche de l'appui", () => {
    assert.deepEqual(coinSaisi(CARTE, { x: 380, y: 190 }), { x: 400, y: 200 });
    assert.deepEqual(coinSaisi(CARTE, { x: 30, y: 20 }), { x: 0, y: 0 });
    assert.deepEqual(coinSaisi({ ...CARTE, marge: 7 }, { x: 5, y: 190 }), { x: -7, y: 207 });
  });

  it("ne soulève rien tant qu'on tire vers l'extérieur", () => {
    const coin = { x: 400, y: 200 };
    assert.equal(pliDe(CARTE, coin, { x: 30, y: 20 }), null);
  });

  it("pose le coin saisi exactement sous le pointeur", () => {
    const coin = { x: 400, y: 200 };
    const deplacement = { x: -120, y: -60 };
    const pli = pliDe(CARTE, coin, deplacement)!;
    assert.ok(proche(appliquer(pli.matrice, coin), { x: 280, y: 140 }));
  });

  it("laisse le pli à sa place : ses points ne bougent pas en se retournant", () => {
    const coin = { x: 0, y: 0 };
    const pli = pliDe(CARTE, coin, { x: 100, y: 0 })!;
    // Tirer le coin haut-gauche de 100 px vers la droite : le pli est la
    // verticale x = 50, et tout ce qui est à sa gauche se soulève.
    assert.ok(proche(appliquer(pli.matrice, { x: 50, y: 123 }), { x: 50, y: 123 }));
    assert.ok(Math.abs(pli.avancement - 50 / 400) < 1e-9);
  });

  it("partage la carte sans rien perdre ni doubler", () => {
    const pli = pliDe(CARTE, { x: 400, y: 0 }, { x: -150, y: 90 })!;
    const aire = (poly: Point[]) =>
      Math.abs(poly.reduce((s, a, i) => s + a.x * poly[(i + 1) % poly.length].y - poly[(i + 1) % poly.length].x * a.y, 0)) / 2;
    assert.ok(Math.abs(aire(pli.reste) + aire(pli.rabat) - 400 * 200) < 1e-6);
  });

  it("le déplacement complet soulève toute la carte", () => {
    for (const coin of [
      { x: 0, y: 0 },
      { x: 400, y: 200 },
      { x: 0, y: 200 },
    ]) {
      const pli = pliDe(CARTE, coin, deplacementComplet(CARTE, coin))!;
      assert.ok(pli.avancement > 0.999, `depuis ${JSON.stringify(coin)} : ${pli.avancement}`);
    }
  });
});

describe("au lâcher : il part, ou se recolle", () => {
  it("part quand plus d'un tiers est soulevé", () => {
    assert.equal(decisionAuLacher(0.5, 0), "decoller");
    assert.equal(decisionAuLacher(0.2, 0), "recoller");
  });

  it("part plus tôt sur un coup sec", () => {
    assert.equal(decisionAuLacher(0.15, 2), "decoller");
    assert.equal(decisionAuLacher(0.05, 2), "recoller");
  });

  it("se recolle si l'on revenait en arrière, même bien soulevé", () => {
    assert.equal(decisionAuLacher(0.8, -1), "recoller");
  });
});
