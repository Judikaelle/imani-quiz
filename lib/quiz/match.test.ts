import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { answerMatches, gradeAnswer } from "./match";

describe("answerMatches", () => {
  it("accepte la réponse exacte", () => {
    assert.ok(answerMatches("Paris", "Paris"));
  });

  it("tolère une faute de frappe", () => {
    assert.ok(answerMatches("Pris", "Paris")); // 1 lettre manquante
  });

  it("accepte une forme alternative même différente de la réponse principale", () => {
    assert.ok(answerMatches("trois", "3", ["trois"]));
  });

  it("refuse une réponse qui ne correspond à aucune forme acceptée", () => {
    assert.ok(!answerMatches("quatre", "3", ["trois"]));
  });

  it("fonctionne sans acceptedAnswers (undefined ou null)", () => {
    assert.ok(answerMatches("Paris", "Paris", undefined));
    assert.ok(answerMatches("Paris", "Paris", null));
  });
});

describe("gradeAnswer", () => {
  it("distingue l'orthographe exacte d'une faute tolérée", () => {
    assert.equal(gradeAnswer("Paris", "Paris"), "exact");
    assert.equal(gradeAnswer("Pris", "Paris"), "typo");
  });

  it("compte l'article et les accents comme exacts, pas seulement comme tolérés", () => {
    assert.equal(gradeAnswer("Bangladesh", "Le Bangladesh"), "exact");
    assert.equal(gradeAnswer("eleve", "élève"), "exact");
  });

  it("retourne wrong au-delà du seuil de tolérance", () => {
    assert.equal(gradeAnswer("Berlin", "Paris"), "wrong");
  });

  it("vérifie aussi les réponses acceptées pour l'exactitude, pas que pour la tolérance", () => {
    assert.equal(gradeAnswer("trois", "3", ["trois"]), "exact");
  });
});
