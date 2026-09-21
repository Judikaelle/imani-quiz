import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { justesRevelees } from "./comptes";

describe("le compte des justes, au tableau des scores", () => {
  // Trois justes, une ratée, une muette, et cinq questions pas encore jouées.
  const duel = [true, false, true, null, true, null, null, null, null, null];

  it("ne compte que les questions déjà révélées", () => {
    // C'est tout l'enjeu : compter le duel entier dirait à la question 2
    // combien de bonnes réponses il reste à venir.
    assert.deepEqual(justesRevelees(duel, 2, true), { justes: 2, sur: 3 });
    assert.deepEqual(justesRevelees(duel, 4, true), { justes: 3, sur: 5 });
  });

  it("attend le décompte pour compter la question en cours", () => {
    // Avant ses points, la question en cours n'est pas révélée : l'inclure
    // annoncerait le verdict pendant que le projecteur le fait attendre.
    assert.deepEqual(justesRevelees(duel, 2, false), { justes: 1, sur: 2 });
    assert.deepEqual(justesRevelees(duel, 0, false), { justes: 0, sur: 0 });
  });

  it("compte une question muette comme une question de moins", () => {
    // Se taire ne rapporte rien, mais la question a bien été posée : elle
    // entre au dénominateur, jamais au numérateur.
    assert.deepEqual(justesRevelees([null, null], 1, true), { justes: 0, sur: 2 });
  });

  it("ne déborde pas de l'historique qu'on lui donne", () => {
    assert.deepEqual(justesRevelees([true, true], 9, true), { justes: 2, sur: 2 });
    assert.deepEqual(justesRevelees([], 3, true), { justes: 0, sur: 0 });
  });
});
