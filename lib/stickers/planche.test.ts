import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { abonnerPlanche, connu, detacher, lirePlanche, marquerDecolle, type StickerDetache, viderPlanche } from "./planche";

const sticker = (id: string): StickerDetache => ({
  id,
  centre: { x: 100, y: 80 },
  largeur: 200,
  hauteur: 90,
  rendu: null,
  dos: "papier",
  libelle: id,
});

beforeEach(() => viderPlanche());

describe("la planche des stickers détachés", () => {
  it("garde un sticker détaché, une seule fois", () => {
    detacher(sticker("q1:enonce:Personne"));
    detacher(sticker("q1:enonce:Personne"));
    assert.equal(lirePlanche().length, 1);
    assert.ok(connu("q1:enonce:Personne"));
  });

  it("le décoller le retire, et il ne revient plus de la session", () => {
    detacher(sticker("a"));
    marquerDecolle("a");
    assert.equal(lirePlanche().length, 0);
    // Un écran qui repeint la même scène ne le recolle pas…
    assert.ok(connu("a"));
    // …et le détacher de nouveau ne le ramène pas.
    detacher(sticker("a"));
    assert.equal(lirePlanche().length, 0);
  });

  it("se souvient aussi d'un sticker décollé avant d'avoir jamais quitté son support", () => {
    marquerDecolle("b");
    assert.ok(connu("b"));
  });

  it("prévient la couche qui peint à chaque changement", () => {
    let appels = 0;
    const desabonner = abonnerPlanche(() => appels++);
    detacher(sticker("c"));
    marquerDecolle("c");
    desabonner();
    detacher(sticker("d"));
    assert.equal(appels, 2);
  });
});
