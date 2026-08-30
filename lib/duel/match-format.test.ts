import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  deciderIssueDuMatch,
  knownRounds,
  MATCH_ROUND_COUNTS,
  MATCH_ROUND_QUESTION_COUNTS,
  playoffLabel,
  roundsToWin,
  scoreOf,
  type RoundOutcome,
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

  it("demande la majorité stricte, sur chaque format proposé", () => {
    // Écrit comme une propriété et non comme une valeur : le jour où les
    // formats changent, c'est la règle qui doit tenir, pas un chiffre.
    for (const n of MATCH_ROUND_COUNTS) {
      const gagnantes = roundsToWin(n);
      assert.ok(2 * gagnantes > n, `BO${n} : ${gagnantes} manches ne font pas une majorité`);
      assert.ok(2 * (gagnantes - 1) <= n, `BO${n} : ${gagnantes} manches en demandent une de trop`);
    }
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

describe("la longueur d'un match tient dans un thème", () => {
  it("le plus long match ne dépasse pas ce qu'un thème peut fournir", () => {
    // Un thème de culture générale porte de l'ordre d'une centaine de
    // questions (voir le commentaire de pickDuelQuestions). Un format qui en
    // demande davantage se répète forcément à l'intérieur du même match —
    // c'est ce qui a fait retirer les formats au-delà du BO7.
    const PLAFOND = 150;
    const plusLong = Math.max(...MATCH_ROUND_COUNTS) * Math.max(...MATCH_ROUND_QUESTION_COUNTS);
    assert.ok(plusLong <= PLAFOND, `un match peut demander ${plusLong} questions, au-delà de ${PLAFOND}`);
  });
});

describe("deciderIssueDuMatch", () => {
  it("désigne qui atteint le seuil", () => {
    // BO3 : deux manches gagnées suffisent, sans attendre la troisième.
    assert.equal(deciderIssueDuMatch(2, 0, 2, 3), "host");
    assert.equal(deciderIssueDuMatch(0, 2, 2, 3), "guest");
  });

  it("laisse le match ouvert tant que rien n'est joué", () => {
    assert.equal(deciderIssueDuMatch(1, 0, 1, 3), null);
    assert.equal(deciderIssueDuMatch(1, 1, 2, 3), null);
  });

  it("un BO3 gagné une manche à zéro n'est pas nul", () => {
    // Le bug historique : une manche à égalité de points épuise les manches
    // sans que personne n'atteigne le seuil, et l'issue revenait à « nul »
    // sans regarder qui avait gagné le plus de manches.
    assert.equal(deciderIssueDuMatch(1, 0, 3, 3), "host");
    assert.equal(deciderIssueDuMatch(0, 1, 3, 3), "guest");
  });

  it("n'est nul que si les deux en ont autant", () => {
    assert.equal(deciderIssueDuMatch(0, 0, 3, 3), "draw");
    assert.equal(deciderIssueDuMatch(1, 1, 3, 3), "draw");
  });
});
