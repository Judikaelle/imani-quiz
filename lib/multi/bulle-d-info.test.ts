import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { tailleDeLInfo } from "./bulle-d-info";

/**
 * Le « Le savais-tu ? » de la royale ne disparaît plus parce qu'il déborde.
 *
 * Il devait tenir en deux lignes (Pierre, 27 octobre 2026) : il se
 * resserrait jusqu'à 0,85 rem, puis se taisait pour tout le monde. À 200 % de
 * zoom ou sur un écran étroit, c'était presque toujours — l'information
 * disparaissait justement pour qui en avait le plus besoin (audit
 * d'accessibilité du 20 novembre 2026). Il garde ses deux lignes quand il le
 * peut, et sinon passe à trois ou quatre, à sa taille d'origine.
 */
const REM = 16;
const BASE = 18;

/** Un texte qui fait `lignes` lignes à la taille d'origine, et en perd une tous les `pas` pixels de moins. */
const texte = (lignes: number, pas = Infinity) => (taille: number | null) =>
  taille === null ? lignes : Math.max(1, lignes - Math.floor((BASE - taille) / pas));

describe("la taille du « Le savais-tu ? »", () => {
  it("garde sa taille quand il tient en deux lignes", () => {
    assert.deepEqual(tailleDeLInfo(texte(2), BASE, REM), { taille: null, tient: true });
  });

  it("se resserre un peu pour tenir en deux lignes, sans descendre sous 0,85 rem", () => {
    const r = tailleDeLInfo(texte(3, 2), BASE, REM);
    assert.equal(r.tient, true);
    assert.ok(r.taille !== null && r.taille >= 0.85 * REM && r.taille < BASE, `taille : ${r.taille}`);
  });

  it("passe à quatre lignes, à sa taille, plutôt que de se taire", () => {
    assert.deepEqual(tailleDeLInfo(texte(4), BASE, REM), { taille: null, tient: true });
    assert.deepEqual(tailleDeLInfo(texte(3), BASE, REM), { taille: null, tient: true });
  });

  it("se tait au-delà de quatre lignes", () => {
    assert.equal(tailleDeLInfo(texte(5), BASE, REM).tient, false);
  });
});
