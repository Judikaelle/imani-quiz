import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { poserPartie } from "@/lib/test-support/parties";
import { listQuestionsRencontrees } from "./history";

const MOI = "pierre";
const AUTRE = "tony";

let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    {
      slug: "qr-qcm",
      name: "QCM",
      questions: 6,
      explanation: "Parce que c'est ainsi.",
      mnemonic: "A comme Attention.",
      choiceNotes: { B: "B est le piège classique." },
    },
  ]);
});

after(() => cleanup());

describe("les questions rencontrées", () => {
  it("toutes, trouvées comme ratées, avec leur astuce et leur explication", async () => {
    await poserPartie(db, {
      joueurs: [{ username: MOI }, { username: AUTRE }],
      questionIds: ["qr-qcm-q0", "qr-qcm-q1"],
      reponses: [
        { username: MOI, questionId: "qr-qcm-q0", correct: true },
        { username: MOI, questionId: "qr-qcm-q1", correct: false, confidence: "high" },
        { username: AUTRE, questionId: "qr-qcm-q0", correct: true },
        { username: AUTRE, questionId: "qr-qcm-q1", correct: true },
      ],
    });
    const qs = await listQuestionsRencontrees(MOI);
    assert.equal(qs.length, 2, "la trouvée compte aussi, pas seulement la ratée");
    const ratee = qs.find((q) => q.questionId === "qr-qcm-q1")!;
    const trouvee = qs.find((q) => q.questionId === "qr-qcm-q0")!;
    assert.equal(trouvee.ratees, 0);
    assert.equal(trouvee.derniere.correct, true);
    assert.equal(trouvee.derniereErreur, null);
    assert.equal(trouvee.mnemonic, "A comme Attention.");
    assert.equal(trouvee.explanation, "Parce que c'est ainsi.");
    assert.equal(ratee.ratees, 1);
    assert.deepEqual(ratee.derniereErreur, { choice: "B", confidence: "high", note: "B est le piège classique." });
  });

  it("une question rattrapée garde sa dernière erreur, et sa dernière rencontre est juste", async () => {
    await poserPartie(db, {
      joueurs: [{ username: MOI }, { username: AUTRE }],
      questionIds: ["qr-qcm-q1"],
      reponses: [
        { username: MOI, questionId: "qr-qcm-q1", correct: true },
        { username: AUTRE, questionId: "qr-qcm-q1", correct: true },
      ],
    });
    const ratee = (await listQuestionsRencontrees(MOI)).find((q) => q.questionId === "qr-qcm-q1")!;
    assert.equal(ratee.vues, 2);
    assert.equal(ratee.ratees, 1);
    assert.equal(ratee.derniere.correct, true, "rattrapée");
    assert.notEqual(ratee.derniereErreur, null);
  });

  it("ne montre pas celles des autres, et rien à qui n'a rien joué", async () => {
    assert.deepEqual(await listQuestionsRencontrees("personne"), []);
  });
});
