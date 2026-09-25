import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { perdentUneVie } from "./royale";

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
