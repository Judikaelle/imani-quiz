import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CADENCE_DU_BALAYAGE_MS,
  dureeDuBalayage,
  estElimine,
  fautRallonger,
  MARGE_ROYALE,
  perdentUneVie,
  questionCloseRoyale,
  royaleTerminee,
  survivants,
  vainqueursRoyale,
} from "./royale";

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

describe("la fin d'un Battle Royale", () => {
  it("continue tant qu'il reste au moins deux personnes", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 2), j("c", 0)]), false);
  });

  it("s'arrête au dernier debout", () => {
    assert.equal(royaleTerminee([j("a", 1), j("b", 0), j("c", 0)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 1), j("b", 0)], new Map([["b", 4]])), ["a"]);
  });

  it("s'arrête aussi quand plus personne ne tient, et couronne les derniers tombés", () => {
    // Deux survivants qui se trompent sur la MÊME question : zéro survivant.
    // Sans cette règle, la partie finirait sans vainqueur.
    const joueurs = [j("a", 0), j("b", 0), j("c", 0)];
    const tours = new Map([
      ["a", 7],
      ["b", 7],
      ["c", 3],
    ]);
    assert.equal(royaleTerminee(joueurs), true);
    assert.deepEqual(vainqueursRoyale(joueurs, tours), ["a", "b"], "ex aequo au dernier tour");
  });

  it("finit à la première élimination quand la partie était à deux", () => {
    // Le minimum d'effectif : rien ne doit boucler.
    assert.equal(royaleTerminee([j("a", 3), j("b", 3)]), false);
    assert.equal(royaleTerminee([j("a", 3), j("b", 0)]), true);
  });

  it("compte un départ comme une sortie, pas comme une élimination", () => {
    assert.equal(royaleTerminee([j("a", 3), j("b", 3, true)]), true);
    assert.deepEqual(vainqueursRoyale([j("a", 3), j("b", 3, true)], new Map()), ["a"]);
  });
});

describe("la fermeture d'une question de royale", () => {
  it("ferme à l'échéance, pas une milliseconde avant", () => {
    assert.equal(questionCloseRoyale(14_999, 15_000), false);
    assert.equal(questionCloseRoyale(15_000, 15_000), true);
    assert.equal(questionCloseRoyale(15_001, 15_000), true);
  });

  it("ne regarde ni les réponses ni les certitudes", () => {
    // Elle ne les prend même pas en paramètre, et c'est le point : l'instant
    // de résolution doit être connu d'avance pour que le client puisse le
    // viser sans rien demander.
    assert.equal(questionCloseRoyale(1_000, 15_000), false);
  });

  it("compare à la limite qu'on lui passe, sans supposer un chrono de quinze secondes", () => {
    // Le titre d'avant annonçait qu'elle « tient sur un chrono allongé », et
    // n'appelait jamais questionTimerSeconds : c'était le premier test avec
    // d'autres nombres, et il laissait croire à une couverture qui n'existait
    // pas. Que l'appelant lui passe bien le chrono ÉTIRÉ ne se voit pas
    // d'ici — la règle ne reçoit qu'un nombre. C'est gardé sur une vraie
    // partie, dans royale-tampon.test.ts.
    assert.equal(questionCloseRoyale(20_000, 37_000), false);
    assert.equal(questionCloseRoyale(37_000, 37_000), true);
  });
});

describe("quand aller chercher d'autres questions", () => {
  it("ne bouge pas tant qu'on est loin du bout", () => {
    assert.equal(fautRallonger(30, 10), false);
  });

  it("part dès qu'on entre dans la marge", () => {
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE), true);
    assert.equal(fautRallonger(30, 30 - MARGE_ROYALE - 1), false);
  });

  it("part aussi quand on a dépassé le bout", () => {
    // Le cas d'une partie déjà arrivée au bout de sa liste : c'est le seul
    // moment où le rallongement décide de la fin de la partie.
    assert.equal(fautRallonger(30, 30), true);
    assert.equal(fautRallonger(3, 7), true);
  });
});

describe("la durée du balayage", () => {
  it("compte un pas par avatar", () => {
    assert.equal(dureeDuBalayage(50), 50 * CADENCE_DU_BALAYAGE_MS);
    assert.equal(dureeDuBalayage(50), 12_500, "douze secondes et demie à cinquante, comme au spec");
  });

  it("raccourcit d'elle-même à mesure que le champ se vide", () => {
    assert.ok(dureeDuBalayage(5) < dureeDuBalayage(50));
    assert.equal(dureeDuBalayage(5), 1_250);
  });

  it("ne rend jamais de durée négative", () => {
    // Le nombre vient d'une liste : une liste vide est un cas réel, pas une
    // faute d'appel — une royale peut se finir sans personne debout.
    assert.equal(dureeDuBalayage(0), 0);
    assert.equal(dureeDuBalayage(-3), 0);
  });
});
