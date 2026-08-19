import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MATCH_ROUND_COUNTS, MATCH_ROUND_QUESTION_COUNTS, playoffLabel, roundsToWin } from "./match-format";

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
