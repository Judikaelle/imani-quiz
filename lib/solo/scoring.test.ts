import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { saigneePour } from "@/lib/duel/scoring";
import { type ReponseSolo, scoreSeance } from "@/lib/solo/scoring";

const limite = () => 15_000;
const rep = (questionId: string, correct: boolean, extra: Partial<ReponseSolo> = {}): ReponseSolo => ({
  questionId,
  correct,
  confidence: "medium",
  answeredAtMs: 4_000,
  stakedAtMs: 6_000,
  ...extra,
});

describe("le barème d'une séance", () => {
  it("ne donne jamais le point de vitesse — il n'y a personne à devancer", () => {
    const bilan = scoreSeance(["q1"], [rep("q1", true, { answeredAtMs: 1, stakedAtMs: 1 })], limite);
    assert.equal(bilan.detail.get("q1")?.speedBonus, 0);
  });

  it("compte la base et la bonne réponse comme en duel", () => {
    const bilan = scoreSeance(["q1"], [rep("q1", true)], limite);
    assert.equal(bilan.points, 10, "5 de base + 5 pour la bonne réponse, annonce moyenne à 0");
  });

  it("applique l'annonce dans les deux sens", () => {
    const ose = scoreSeance(["q1"], [rep("q1", true, { confidence: "certain" })], limite);
    const rate = scoreSeance(["q1"], [rep("q1", false, { confidence: "certain" })], limite);
    assert.equal(ose.points, 12, "les yeux fermés et juste : +2");
    assert.equal(rate.points, 0, "les yeux fermés et faux : la base entière y passe");
  });

  it("fait courir la série, et la brise à la première erreur", () => {
    const ids = ["q1", "q2", "q3", "q4"];
    const bilan = scoreSeance(ids, [rep("q1", true), rep("q2", true), rep("q3", false), rep("q4", true)], limite);
    assert.equal(bilan.detail.get("q2")?.comboBonus, 1, "deuxième d'affilée");
    assert.equal(bilan.detail.get("q4")?.comboBonus, 0, "la série est repartie de zéro");
    assert.equal(bilan.meilleureSerie, 2);
  });

  it("prélève la saignée sur ce qui existe, jamais au-delà", () => {
    // Première question, rien d'acquis : le retard ne peut rien reprendre.
    const bilan = scoreSeance(["q1"], [rep("q1", true, { stakedAtMs: 40_000 })], limite);
    assert.ok(bilan.points >= 0, `un score négatif : ${bilan.points}`);
    assert.equal(bilan.detail.get("q1")?.saignee, 0);
  });

  it("décompte le temps et brise la série sur une question sans réponse", () => {
    const bilan = scoreSeance(["q1", "q2", "q3"], [rep("q1", true), rep("q3", true)], limite);
    assert.equal(bilan.detail.get("q2")?.saignee, 10, "dix points, c'est tout ce qu'il avait");
    assert.equal(bilan.detail.get("q2")?.points, 0, "se taire ne mérite pas la base");
    assert.equal(bilan.detail.get("q3")?.comboBonus, 0, "la série ne survit pas au silence");
    assert.equal(bilan.repondues, 2);
  });

  it("ne reprend au silence que ce que la saignée a eu le temps de manger", () => {
    // Le cas qui distingue les deux règles : avec cent points derrière soi,
    // laisser passer une question coûtait tout. Elle coûte maintenant la
    // grâce entière, et pas un point de plus.
    const ids = ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "muette"];
    const bilan = scoreSeance(
      ids,
      ids.slice(0, 8).map((qid) => rep(qid, true)),
      limite,
    );
    const avant = 8 * 5 + 8 * 5 + (0 + 1 + 2 + 3 + 4 + 4 + 4 + 4); // base, juste, série plafonnée
    const mange = saigneePour(DUEL_STAKE_GRACE_SECONDS * 1000);
    assert.equal(bilan.detail.get("muette")?.saignee, mange);
    assert.equal(bilan.points, avant - mange, "la muette ne rapporte rien, elle ne fait que coûter");
  });

  it("moyenne les temps d'engagement, pas ceux du premier clic", () => {
    const bilan = scoreSeance(
      ["q1", "q2"],
      [rep("q1", true, { stakedAtMs: 4_000 }), rep("q2", true, { stakedAtMs: 8_000 })],
      limite,
    );
    assert.equal(bilan.moyenneMs, 6_000);
  });

  it("ne moyenne rien quand rien n'a été joué", () => {
    assert.equal(scoreSeance(["q1"], [], limite).moyenneMs, null);
  });
});
