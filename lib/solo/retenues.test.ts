import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compterRetenues, type Rencontre } from "@/lib/solo/retenues";

/** Une rencontre, datée en minutes depuis une origine arbitraire. */
function r(questionId: string, correct: boolean, minute: number): Rencontre {
  return { questionId, correct, quand: new Date(2026, 0, 1, 12, minute) };
}

/** Comme la base les rend : la plus récente en tête. */
function recentDAbord(...rencontres: Rencontre[]): Rencontre[] {
  return [...rencontres].sort((a, b) => b.quand.getTime() - a.quand.getTime());
}

describe("ce qu'on retient", () => {
  it("ne dit rien de rien", () => {
    assert.deepEqual(compterRetenues([], []), { vues: 0, revues: 0, acquises: 0, resistent: 0, sues: 0 });
  });

  it("compte comme acquise une question ratée puis retrouvée", () => {
    // C'est la définition : on l'a manquée, on l'a revue, elle tient.
    const compte = compterRetenues(recentDAbord(r("q1", false, 0), r("q1", true, 10)), []);
    assert.equal(compte.acquises, 1);
    assert.equal(compte.resistent, 0);
    assert.equal(compte.sues, 0);
  });

  it("ne compte pas comme acquise une question qu'on n'a jamais ratée", () => {
    // Deux fois juste ne prouve pas qu'on a appris : on savait déjà. Les
    // mélanger gonflerait le chiffre qui compte, et le rendrait faux.
    const compte = compterRetenues(recentDAbord(r("q1", true, 0), r("q1", true, 10)), []);
    assert.equal(compte.sues, 1);
    assert.equal(compte.acquises, 0);
  });

  it("range sous « résistent » ce qui est faux à la dernière rencontre", () => {
    // Même si on l'avait eue juste avant : c'est la dernière qui dit où on en
    // est, pas la meilleure.
    const compte = compterRetenues(recentDAbord(r("q1", true, 0), r("q1", false, 10)), []);
    assert.equal(compte.resistent, 1);
    assert.equal(compte.acquises, 0);
    assert.equal(compte.sues, 0);
  });

  it("répartit chaque question vue dans une famille et une seule", () => {
    const compte = compterRetenues(
      recentDAbord(
        r("acquise", false, 0),
        r("acquise", true, 30),
        r("resiste", true, 1),
        r("resiste", false, 31),
        r("sue", true, 2),
        r("vue-une-fois", false, 3),
      ),
      [],
    );
    assert.equal(compte.vues, 4);
    assert.equal(compte.acquises + compte.resistent + compte.sues, compte.vues);
  });

  it("ne compte comme revue que ce qu'on a rencontré deux fois", () => {
    const compte = compterRetenues(recentDAbord(r("q1", false, 0), r("q1", true, 10), r("q2", true, 5)), []);
    assert.equal(compte.vues, 2);
    assert.equal(compte.revues, 1);
  });

  it("mêle le duel et l'entraînement sur la même question", () => {
    // C'est la personne qui apprend, pas le mode de jeu : ratée en duel,
    // retrouvée à l'entraînement, c'est acquis.
    const compte = compterRetenues([r("q1", false, 0)], [r("q1", true, 10)]);
    assert.equal(compte.vues, 1);
    assert.equal(compte.revues, 1);
    assert.equal(compte.acquises, 1);
  });

  it("garde l'ordre de chaque source quand la seconde ne départage pas", () => {
    // Drizzle horodate à la seconde : deux réponses de la même seconde ont la
    // même date. Chaque liste arrive déjà triée par sa clé, la plus récente
    // en tête, et le tri de fusion est stable — donc la première de la liste
    // reste la plus récente. Sans cela, une question corrigée dans la même
    // seconde serait annoncée comme résistante.
    const memeSeconde = new Date(2026, 0, 1, 12, 0, 0);
    const compte = compterRetenues(
      [
        { questionId: "q1", correct: true, quand: memeSeconde },
        { questionId: "q1", correct: false, quand: memeSeconde },
      ],
      [],
    );
    assert.equal(compte.acquises, 1, "la dernière rencontre de la seconde a été prise pour la première");
    assert.equal(compte.resistent, 0);
  });
});
