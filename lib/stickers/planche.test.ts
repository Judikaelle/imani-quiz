import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  abonnerPlanche,
  connu,
  detacher,
  lirePlanche,
  margesLibres,
  marquerDecolle,
  prendreLesMarges,
  rangerLaPlanche,
  type StickerDetache,
  viderPlanche,
} from "./planche";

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

  it("rangée en quittant la partie, elle se vide, et ce qui en part ne revient pas", () => {
    detacher(sticker("e"));
    detacher(sticker("f"));
    rangerLaPlanche();
    assert.equal(lirePlanche().length, 0);
    // L'écran de la partie, rouvert depuis l'Historique, repeint sa scène.
    detacher(sticker("e"));
    assert.equal(lirePlanche().length, 0);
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

  it("rend les marges quand le dernier écran qui les tenait s'en va, et une seule fois", () => {
    assert.ok(margesLibres());
    const royale = prendreLesMarges();
    const autre = prendreLesMarges();
    royale();
    royale();
    // Rendre deux fois ne vaut pas pour l'autre écran, qui les tient encore.
    assert.ok(!margesLibres());
    autre();
    assert.ok(margesLibres());
  });
});
