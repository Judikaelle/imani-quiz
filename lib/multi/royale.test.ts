import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { estElimine, perdentUneVie, survivants } from "./royale";

describe("qui perd une vie", () => {
  it("épargne qui a répondu juste", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: true }]), []);
  });

  it("prend une vie à qui a répondu faux", () => {
    assert.deepEqual(perdentUneVie(["a"], [{ username: "a", correct: false }]), ["a"]);
  });

  it("prend une vie à qui n'a pas répondu du tout", () => {
    // Le muet, c'est l'absence de ligne : rien à inventer côté détection.
    assert.deepEqual(perdentUneVie(["a"], []), ["a"]);
  });

  it("ne regarde que les actifs — un joueur parti ne perd rien", () => {
    // `actifs` est construit par l'appelant et exclut déjà les partis et les
    // éliminés ; la règle ne doit pas les rattraper par la liste des réponses.
    assert.deepEqual(perdentUneVie(["a"], [{ username: "parti", correct: false }]), ["a"]);
    assert.deepEqual(perdentUneVie([], [{ username: "parti", correct: false }]), []);
  });

  it("rend les perdants dans l'ordre des actifs, sans doublon", () => {
    const perdants = perdentUneVie(["a", "b", "c"], [{ username: "b", correct: true }]);
    assert.deepEqual(perdants, ["a", "c"]);
  });
});

const j = (username: string, vies: number, abandonne = false) => ({ username, vies, abandonne });

describe("qui est encore en lice", () => {
  it("garde qui a au moins une vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 1)]), ["a", "b"]);
  });

  it("écarte qui n'a plus de vie", () => {
    assert.deepEqual(survivants([j("a", 3), j("b", 0)]), ["a"]);
  });

  it("écarte aussi qui est parti, même avec des vies en réserve", () => {
    // Partir et être éliminé sont deux choses ; ni l'un ni l'autre ne survit.
    assert.deepEqual(survivants([j("a", 3), j("b", 2, true)]), ["a"]);
  });

  it("distingue l'éliminé du parti", () => {
    assert.equal(estElimine(j("b", 0)), true);
    assert.equal(estElimine(j("b", 2, true)), false, "parti n'est pas éliminé — il ne regardera pas");
  });
});
