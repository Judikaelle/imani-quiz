import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  MANCHES_GARDEES,
  type MancheNotee,
  manchesEnCache,
  mettreEnCacheManche,
  viderCacheManches,
} from "./cache-manches";

const note = (hostPoints: number): MancheNotee => ({
  hostPoints,
  guestPoints: 0,
  hostCorrect: 3,
  guestCorrect: 0,
  hostBestCombo: 3,
  guestBestCombo: 0,
  winner: "host",
});

describe("le cache des manches notées", () => {
  beforeEach(() => viderCacheManches());

  it("rend ce qu'on lui a confié, et rien d'autre", () => {
    mettreEnCacheManche("m1", note(30));
    const trouvees = manchesEnCache(["m1", "m2"]);
    assert.equal(trouvees.get("m1")?.hostPoints, 30);
    assert.equal(trouvees.has("m2"), false, "une manche jamais notée ne doit pas sortir du cache");
  });

  it("ne garde pas la note de tous les matchs jamais joués", () => {
    for (let i = 0; i <= MANCHES_GARDEES; i++) mettreEnCacheManche(`m${i}`, note(i));
    assert.equal(manchesEnCache(["m0"]).size, 0, "la plus ancienne aurait dû sortir");
    assert.equal(manchesEnCache([`m${MANCHES_GARDEES}`]).size, 1, "la dernière arrivée doit rester");
  });
});
