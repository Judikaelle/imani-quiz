import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scoreDuel } from "@/lib/duel/scoring";
import { classer, comparerClassement, scorePartie } from "./scoring";

const limite = () => 15_000;
const rep = (username: string, questionId: string, correct: boolean, ms: number) => ({
  username,
  questionId,
  correct,
  answeredAtMs: ms,
  stakedAtMs: ms,
  confidence: "medium" as const,
});

describe("le score d'une partie à plusieurs", () => {
  it("à deux, compte exactement comme un duel", () => {
    const qs = ["q1", "q2", "q3"];
    const reponses = [
      rep("a", "q1", true, 2_000),
      rep("b", "q1", true, 3_000),
      rep("a", "q2", false, 4_000),
      rep("b", "q2", true, 6_000),
      rep("b", "q3", true, 1_000),
    ];
    const duel = scoreDuel(qs, "a", "b", reponses, limite);
    const partie = scorePartie(qs, ["a", "b"], reponses, limite);
    assert.equal(partie.get("a")!.points, duel.host.points);
    assert.equal(partie.get("b")!.points, duel.guest.points);
  });

  it("le point de vitesse ne va qu'au plus rapide des trois", () => {
    const reponses = [rep("a", "q1", true, 2_000), rep("b", "q1", true, 3_000), rep("c", "q1", true, 4_000)];
    const scores = scorePartie(["q1"], ["a", "b", "c"], reponses, limite);
    assert.equal(scores.get("a")!.perQuestion.get("q1")!.speedBonus, 1);
    assert.equal(scores.get("b")!.perQuestion.get("q1")!.speedBonus, 0);
    assert.equal(scores.get("c")!.perQuestion.get("q1")!.speedBonus, 0);
  });

  it("un joueur sans aucune réponse figure quand même au classement", () => {
    const scores = scorePartie(["q1"], ["a", "muet"], [rep("a", "q1", true, 2_000)], limite);
    const classement = classer(scores);
    assert.deepEqual(
      classement.map((l) => [l.username, l.rang]),
      [
        ["a", 1],
        ["muet", 2],
      ],
    );
  });
});

describe("le départage au classement", () => {
  const ligne = (o: Partial<Parameters<typeof comparerClassement>[0]>) => ({
    username: "x",
    points: 20,
    correct: 2,
    answered: 3,
    averageMs: 4_000,
    bestCombo: 1,
    ...o,
  });

  it("à points égaux, les bonnes réponses, puis le temps moyen", () => {
    assert.ok(comparerClassement(ligne({ correct: 3 }), ligne({ correct: 2 })) < 0);
    assert.ok(comparerClassement(ligne({ averageMs: 3_000 }), ligne({ averageMs: 5_000 })) < 0);
  });

  it("sans aucune réponse, on ne gagne pas au chrono", () => {
    assert.ok(comparerClassement(ligne({ averageMs: null }), ligne({ averageMs: 9_000 })) > 0);
    assert.ok(comparerClassement(ligne({ averageMs: 9_000 }), ligne({ averageMs: null })) < 0);
  });

  it("une égalité parfaite partage le rang", () => {
    assert.equal(comparerClassement(ligne({}), ligne({})), 0);
  });
});
