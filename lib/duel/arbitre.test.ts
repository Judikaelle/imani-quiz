import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DUEL_STAKE_GRACE_SECONDS, doitArbitrer } from "@/lib/duel/queries";

const partie = (depuisMs: number | null, timerSeconds = 15) => ({
  hostUsername: "pierre",
  questionStartedAt: depuisMs === null ? null : new Date(1_000_000 - depuisMs),
  timerSeconds,
});

describe("qui arbitre", () => {
  it("l'hôte, toujours", () => {
    assert.equal(doitArbitrer(partie(2_000), "pierre", 1_000_000), true);
    assert.equal(doitArbitrer(partie(null), "pierre", 1_000_000), true);
  });

  it("pas l'invité, tant que la question est dans les temps", () => {
    // C'est tout le gain : deux joueurs qui sondent, un seul qui écrit.
    assert.equal(doitArbitrer(partie(2_000), "tony", 1_000_000), false);
    assert.equal(doitArbitrer(partie(15_000), "tony", 1_000_000), false);
  });

  it("l'invité reprend la main quand la question est restée ouverte trop longtemps", () => {
    // Le filet : si l'hôte ferme son onglet au milieu d'une question, personne
    // ne la fermerait, et le duel resterait ouvert indéfiniment.
    const bienApres = (15 + DUEL_STAKE_GRACE_SECONDS) * 1000 + 1;
    assert.equal(doitArbitrer(partie(bienApres), "tony", 1_000_000), true);
  });

  it("n'arbitre pas pour un invité sur une partie qui n'a pas commencé", () => {
    assert.equal(doitArbitrer(partie(null), "tony", 1_000_000), false);
  });

  it("suit le chrono de la partie, pas une durée fixe", () => {
    const long = (30 + DUEL_STAKE_GRACE_SECONDS) * 1000 - 1;
    assert.equal(doitArbitrer(partie(long, 30), "tony", 1_000_000), false);
    assert.equal(doitArbitrer(partie(long + 2, 30), "tony", 1_000_000), true);
  });
});
