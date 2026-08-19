import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { questionPoints, questionTimerSeconds, scoreDuel } from "./scoring";

function question(overrides: Partial<SessionQuestion>): SessionQuestion {
  return {
    id: "q1",
    mode: "qcm",
    question: "Question ?",
    choices: null,
    answer: "Réponse",
    acceptedAnswers: null,
    explanation: null,
    image: null,
    mnemonic: null,
    choiceNotes: null,
    documentId: "doc1",
    documentTitle: "Document",
    documentSlug: "document",
    ...overrides,
  };
}

describe("questionPoints", () => {
  it("une réponse pile à la limite du chrono ne touche aucun bonus de vitesse", () => {
    const b = questionPoints(10_000, 10_000, 1, null);
    assert.equal(b.speedFraction, 0);
    assert.equal(b.speed, 0);
    assert.equal(b.points, 10); // base seule, combo ×1, certitude ×1
  });

  it("une réponse instantanée touche le bonus de vitesse plein", () => {
    const b = questionPoints(0, 10_000, 1, null);
    assert.equal(b.speedFraction, 1);
    assert.equal(b.speed, 10);
    assert.equal(b.points, 20); // (10 base + 10 vitesse) × 1 × 1
  });

  it("le multiplicateur de série grandit avec le combo, plafonné à ×2", () => {
    const combo1 = questionPoints(0, 10_000, 1, null);
    const combo5 = questionPoints(0, 10_000, 5, null);
    const combo50 = questionPoints(0, 10_000, 50, null);
    assert.equal(combo1.comboMultiplier, 1);
    assert.equal(combo5.comboMultiplier, 2); // 1 + 0.25×4 = 2, déjà au plafond
    assert.equal(combo50.comboMultiplier, 2); // ne dépasse jamais DUEL_COMBO_MAX
  });

  it("le multiplicateur de certitude vient directement de CONFIDENCE_MULTIPLIER", () => {
    const certain = questionPoints(0, 10_000, 1, "certain");
    const low = questionPoints(0, 10_000, 1, "low");
    assert.equal(certain.confidenceMultiplier, 1.45);
    assert.equal(low.confidenceMultiplier, 0.7);
    assert.ok(certain.points > low.points, "s'avancer davantage doit rapporter plus sur une réponse juste");
  });

  it("sans chrono (limitMs = 0), la fraction de vitesse est nulle plutôt qu'une division par zéro", () => {
    const b = questionPoints(0, 0, 1, null);
    assert.equal(b.speedFraction, 0);
    assert.ok(Number.isFinite(b.points));
  });
});

describe("scoreDuel — combo et pénalité de rate", () => {
  const questionIds = ["q1", "q2", "q3", "q4"];
  const limitMsFor = () => 10_000;

  it("une série de bonnes réponses fait grandir le combo à chaque question", () => {
    const answers = questionIds.map((questionId) => ({
      username: "host",
      questionId,
      correct: true,
      answeredAtMs: 0,
      confidence: null,
    }));
    const { host } = scoreDuel(questionIds, "host", "guest", answers, limitMsFor);
    assert.equal(host.correct, 4);
    assert.equal(host.bestCombo, 4);
  });

  it("une seule faute fait redescendre le combo d'un cran, pas à zéro", () => {
    const answers = [
      { username: "host", questionId: "q1", correct: true, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q2", correct: true, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q3", correct: false, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q4", correct: true, answeredAtMs: 0, confidence: null },
    ];
    const { host } = scoreDuel(questionIds, "host", "guest", answers, limitMsFor);
    // q1: run=1, q2: run=2 (bestCombo=2), q3: raté (run 2->1, pas de points), q4: run=2 à nouveau
    assert.equal(host.bestCombo, 2);
    const q4 = host.perQuestion.get("q4");
    assert.equal(q4?.combo, 2, "le combo repart de 1 en dessous du pic, pas de zéro, après une seule faute");
  });

  it("deux fautes d'affilée cassent complètement la série", () => {
    const answers = [
      { username: "host", questionId: "q1", correct: true, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q2", correct: true, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q3", correct: false, answeredAtMs: 0, confidence: null },
      { username: "host", questionId: "q4", correct: false, answeredAtMs: 0, confidence: null },
    ];
    const { host } = scoreDuel(questionIds, "host", "guest", answers, limitMsFor);
    assert.equal(host.bestCombo, 2);
    assert.equal(host.correct, 2);
  });

  it("une question jamais répondue compte comme une faute pour le combo, sans entrer dans 'answered'", () => {
    const answers = [{ username: "host", questionId: "q1", correct: true, answeredAtMs: 0, confidence: null }];
    const { host } = scoreDuel(questionIds, "host", "guest", answers, limitMsFor);
    assert.equal(host.answered, 1);
    assert.equal(host.correct, 1);
  });

  it("compte qui a répondu le plus vite, question par question", () => {
    const answers = [
      { username: "host", questionId: "q1", correct: true, answeredAtMs: 1000, confidence: null },
      { username: "guest", questionId: "q1", correct: true, answeredAtMs: 2000, confidence: null },
      { username: "host", questionId: "q2", correct: true, answeredAtMs: 3000, confidence: null },
      { username: "guest", questionId: "q2", correct: true, answeredAtMs: 500, confidence: null },
    ];
    const { host, guest } = scoreDuel(questionIds, "host", "guest", answers, limitMsFor);
    assert.equal(host.fastest, 1); // q1
    assert.equal(guest.fastest, 1); // q2
  });

  it("sans second joueur, retourne un résumé vide plutôt que de planter", () => {
    const { guest } = scoreDuel(questionIds, "host", null, [], limitMsFor);
    assert.equal(guest.points, 0);
    assert.equal(guest.answered, 0);
  });
});

describe("questionTimerSeconds", () => {
  const baseSeconds = 15;

  it("sans question chargée, retourne le chrono de base tel quel", () => {
    assert.equal(questionTimerSeconds(null, baseSeconds), baseSeconds);
  });

  it("une question courte ne gagne aucun temps supplémentaire", () => {
    const q = question({ question: "2 + 2 ?", choices: ["3", "4", "5", "6"], answer: "4" });
    assert.equal(questionTimerSeconds(q, baseSeconds), baseSeconds);
  });

  it("une question longue gagne du temps de lecture, plafonné à 2,5× le chrono de base", () => {
    const veryLong = question({ question: "x".repeat(1000), choices: [], answer: "y" });
    const seconds = questionTimerSeconds(veryLong, baseSeconds);
    assert.ok(seconds > baseSeconds, "une question longue doit gagner du temps");
    assert.ok(seconds <= Math.round(baseSeconds * 2.5), "jamais plus de 2,5× le chrono de base");
  });

  it("une illustration ajoute du temps même sur une question autrement courte", () => {
    const withImage = question({ question: "2 + 2 ?", choices: ["4"], answer: "4", image: "x.png" });
    assert.ok(questionTimerSeconds(withImage, baseSeconds) > baseSeconds);
  });
});
