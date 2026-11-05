import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lectureDeLaQuestion } from "./fin-de-partie";

const reponses = {
  moi: { correct: false, choice: "Sydney", ms: 3_000, confidence: "high" as const },
  bip: { correct: true, choice: "Canberra", ms: 2_000, confidence: "certain" as const },
  watt: { correct: false, choice: "Perth", ms: 4_000, confidence: "low" as const },
};

describe("le détail d'une question sous le classement", () => {
  it("dit ma réponse, fausse ici, et ce que les autres ont raté", () => {
    const l = lectureDeLaQuestion({ reponses }, ["bip", "moi", "watt", "boulon"], "moi");
    assert.deepEqual(l.moi, { choice: "Sydney", correct: false });
    assert.deepEqual(l.trouvee, ["bip"]);
    assert.deepEqual(l.ratee, [{ username: "watt", choice: "Perth" }]);
    assert.deepEqual(l.muets, ["boulon"]);
  });

  it("sans réponse de ma part, je suis parmi les muets, pas parmi les erreurs", () => {
    const l = lectureDeLaQuestion({ reponses }, ["bip", "watt", "toi"], "toi");
    assert.equal(l.moi, null);
    assert.deepEqual(l.muets, ["toi"]);
    assert.ok(!l.ratee.some((x) => x.username === "toi"));
  });
});
