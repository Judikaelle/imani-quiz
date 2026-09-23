import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { deciderIssueDuMatchMulti, winsOf } from "./match-format";

describe("l'issue d'un match de Playoffs à plusieurs", () => {
  const joueurs = ["a", "b", "c", "d"];
  const wins = (o: Record<string, number>) => new Map(Object.entries(o));

  it("continue tant que personne n'a la majorité et qu'il reste des manches", () => {
    assert.equal(deciderIssueDuMatchMulti(wins({ a: 1 }), joueurs, 1, 3), null);
    assert.equal(deciderIssueDuMatchMulti(wins({ a: 1, b: 1 }), joueurs, 2, 5), null);
  });

  it("s'arrête net dès que quelqu'un atteint la majorité — même manches restantes", () => {
    // BO3 : 2 manches sur 3 suffisent, la troisième ne se jouerait jamais.
    assert.deepEqual(deciderIssueDuMatchMulti(wins({ a: 2, b: 0 }), joueurs, 2, 3), ["a"]);
  });

  it("les manches épuisées désignent le meilleur total", () => {
    assert.deepEqual(deciderIssueDuMatchMulti(wins({ a: 2, b: 1, c: 2 }), joueurs, 5, 5), ["a", "c"]);
  });

  it("un match sans aucun gagnant de manche est nul entre tout le monde", () => {
    assert.deepEqual(deciderIssueDuMatchMulti(wins({}), joueurs, 3, 3), joueurs);
  });

  it("un joueur qui a quitté peut encore compter dans le décompte final", () => {
    // A gagné la manche 1 puis est parti ; b et c se disputent le reste.
    // Le format s'épuise sans que b ou c n'atteigne la majorité : a reste
    // devant sur son seul point d'avance.
    assert.deepEqual(deciderIssueDuMatchMulti(wins({ a: 1, b: 1, c: 1 }), joueurs, 3, 3), ["a", "b", "c"]);
    assert.deepEqual(deciderIssueDuMatchMulti(wins({ a: 2, b: 1, c: 1 }), joueurs, 4, 4), ["a"]);
  });
});

describe("winsOf", () => {
  it("compte les manches gagnées par ce joueur, parmi celles qu'on lui montre", () => {
    const rounds = [
      { round: 1, winner: "a" },
      { round: 2, winner: "b" },
      { round: 3, winner: "a" },
      { round: 4, winner: null },
    ];
    assert.equal(winsOf(rounds, "a"), 2);
    assert.equal(winsOf(rounds, "b"), 1);
    assert.equal(winsOf(rounds, "c"), 0);
  });
});
