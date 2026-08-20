import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  knownRounds,
  MATCH_ROUND_COUNTS,
  MATCH_ROUND_QUESTION_COUNTS,
  playoffLabel,
  type RoundOutcome,
  roundsToWin,
  scoreOf,
} from "./match-format";

describe("roundsToWin", () => {
  it("BO3 : il faut 2 manches gagnées", () => {
    assert.equal(roundsToWin(3), 2);
  });

  it("BO5 : il faut 3 manches gagnées", () => {
    assert.equal(roundsToWin(5), 3);
  });

  it("BO1 : une seule manche gagnée suffit", () => {
    assert.equal(roundsToWin(1), 1);
  });

  it("reste calculable sur le plus grand format proposé", () => {
    assert.equal(roundsToWin(Math.max(...MATCH_ROUND_COUNTS)), 11);
  });
});

describe("MATCH_ROUND_COUNTS", () => {
  it("ne contient que des valeurs impaires — un format pair pourrait finir à égalité sans départage", () => {
    for (const n of MATCH_ROUND_COUNTS) assert.equal(n % 2, 1, `${n} est pair`);
  });
});

describe("MATCH_ROUND_QUESTION_COUNTS", () => {
  it("est non vide et strictement croissant", () => {
    assert.ok(MATCH_ROUND_QUESTION_COUNTS.length > 0);
    for (let i = 1; i < MATCH_ROUND_QUESTION_COUNTS.length; i++) {
      assert.ok(MATCH_ROUND_QUESTION_COUNTS[i] > MATCH_ROUND_QUESTION_COUNTS[i - 1]);
    }
  });
});

describe("playoffLabel", () => {
  it("compose le label à partir du format", () => {
    assert.equal(playoffLabel(5), "Playoffs BO5");
  });
});

describe("knownRounds — ce qu'un joueur a le droit de savoir", () => {
  /** Un BO5 : l'hôte a pris les manches 1 et 3, l'invité la 2, la 4 est nulle, la 5 n'est pas jouée. */
  const rounds: RoundOutcome[] = [
    { round: 1, winner: "host" },
    { round: 2, winner: "guest" },
    { round: 3, winner: "host" },
    { round: 4, winner: "draw" },
    { round: 5, winner: null },
  ];

  it("retient les manches déjà dépassées", () => {
    assert.deepEqual(
      knownRounds(rounds, 3, new Set()).map((r) => r.round),
      [1, 2],
    );
  });

  it("cache la manche regardée tant que son reveal n'a pas été joué", () => {
    assert.equal(
      knownRounds(rounds, 3, new Set()).some((r) => r.round === 3),
      false,
    );
  });

  it("la révèle une fois son reveal joué", () => {
    assert.deepEqual(
      knownRounds(rounds, 3, new Set([3])).map((r) => r.round),
      [1, 2, 3],
    );
  });

  it("ne divulgue jamais une manche postérieure, même terminée", () => {
    // C'est le cas qui protège de l'avenir : si les manches finissaient par
    // s'enchaîner sans lobby « prêt », la suivante pourrait se terminer toute
    // seule au chrono pendant qu'on regarde le reveal de la précédente.
    const enAvance: RoundOutcome[] = [
      { round: 1, winner: "host" },
      { round: 2, winner: "guest" },
    ];
    assert.deepEqual(
      knownRounds(enAvance, 1, new Set([1])).map((r) => r.round),
      [1],
    );
  });

  it("écarte une manche sans vainqueur", () => {
    assert.equal(
      knownRounds(rounds, 5, new Set([5])).some((r) => r.round === 5),
      false,
    );
  });
});

describe("scoreOf", () => {
  const rounds: RoundOutcome[] = [
    { round: 1, winner: "host" },
    { round: 2, winner: "guest" },
    { round: 3, winner: "host" },
    { round: 4, winner: "draw" },
  ];

  it("compte du point de vue de l'hôte", () => {
    assert.deepEqual(scoreOf(rounds, "host"), { mine: 2, theirs: 1 });
  });

  it("s'inverse du point de vue de l'invité", () => {
    assert.deepEqual(scoreOf(rounds, "guest"), { mine: 1, theirs: 2 });
  });

  it("ne crédite personne d'une manche nulle", () => {
    const h = scoreOf(rounds, "host");
    assert.equal(h.mine + h.theirs, 3, "les 4 manches jouées dont une nulle donnent 3 victoires");
  });
});
