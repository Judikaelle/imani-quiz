import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MONTEE_DE_LA_DEUXIEME_MS, MONTEE_DE_LA_PREMIERE_MS, MONTEE_DE_LA_TROISIEME_MS, phraseDuPodium, podiumDe } from "./podium";

const l = (username: string, rang: number, points: number) => ({ username, rang, points });
const SIX = [l("bip", 1, 46), l("toi", 2, 41), l("pixel", 3, 38), l("watt", 4, 30), l("boulon", 5, 22), l("circuit", 6, 9)];

describe("le podium de la finale", () => {
  it("range les trois premiers dans l'ordre où l'œil les attend, et les suivants en une ligne", () => {
    const p = podiumDe(SIX);
    assert.deepEqual(
      p.marches.map((m) => m.username),
      ["toi", "bip", "pixel"],
    );
    assert.deepEqual(
      p.suite.map((x) => x.username),
      ["watt", "boulon", "circuit"],
    );
    assert.deepEqual(p.vainqueurs, ["bip"]);
  });

  it("monte de la troisième marche à la première, la plus haute en dernier", () => {
    const quand = Object.fromEntries(podiumDe(SIX).marches.map((m) => [m.username, m.monte]));
    assert.ok(quand.pixel < quand.toi && quand.toi < quand.bip);
    assert.deepEqual([quand.pixel, quand.toi, quand.bip], [MONTEE_DE_LA_TROISIEME_MS, MONTEE_DE_LA_DEUXIEME_MS, MONTEE_DE_LA_PREMIERE_MS]);
    assert.deepEqual(
      podiumDe(SIX).marches.map((m) => m.hauteur),
      [2, 1, 3],
    );
  });

  it("à égalité parfaite, deux joueurs montent ensemble, à la même hauteur", () => {
    const p = podiumDe([l("bip", 1, 40), l("toi", 1, 40), l("pixel", 3, 38)]);
    const [gauche, centre] = p.marches;
    assert.equal(gauche.monte, centre.monte);
    assert.equal(gauche.hauteur, centre.hauteur);
    assert.deepEqual(p.vainqueurs, ["bip", "toi"]);
  });

  it("à deux, deux marches", () => {
    assert.deepEqual(
      podiumDe([l("toi", 1, 30), l("bip", 2, 20)]).marches.map((m) => m.username),
      ["bip", "toi"],
    );
  });
});

describe("ce que dit le podium", () => {
  it("à qui gagne, à qui perd, et à qui regarde", () => {
    assert.equal(phraseDuPodium(SIX, "bip"), "Victoire : 1ʳᵉ place, 46 pts.");
    assert.equal(phraseDuPodium(SIX, "toi"), "Tu finis 2ᵉ, avec 41 pts.");
    assert.equal(phraseDuPodium(SIX, "personne"), "Victoire de Bip, avec 46 pts.");
  });

  it("une victoire partagée se dit partagée", () => {
    const ex = [l("bip", 1, 40), l("toi", 1, 40), l("pixel", 3, 1)];
    assert.equal(phraseDuPodium(ex, "toi"), "Victoire partagée avec Bip, 40 pts.");
    assert.equal(phraseDuPodium(ex, "pixel"), "Tu finis 3ᵉ, avec 1 pt.");
    assert.equal(phraseDuPodium(ex, "personne"), "Victoire partagée : Bip et Toi, 40 pts.");
  });
});
