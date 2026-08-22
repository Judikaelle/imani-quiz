import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { quizAttempt, quizSession } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { submitSession } from "./actions";

let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ contentDb: db, cleanup } = await useTestDb());
  await seedThemes([{ slug: "cg-histoire", name: "Histoire", questions: 3 }]);
});

after(() => cleanup());

describe("submitSession — l'historique de quiz partagé avec Hyphe", () => {
  it("enregistre une manche jouée sur de vraies questions", async () => {
    const result = await submitSession("cg-histoire", [
      { questionId: "cg-histoire-q0", correct: true, confidence: "high" },
      { questionId: "cg-histoire-q1", correct: false },
    ]);
    assert.ok(result);
    assert.equal(result.score, 1);
    assert.equal(result.total, 2);
    const attempts = await db.select().from(quizAttempt).where(eq(quizAttempt.sessionId, result.id)).all();
    assert.equal(attempts.length, 2);
    assert.equal(attempts.find((a) => a.questionId === "cg-histoire-q0")?.confidence, "high");
  });

  it("n'écrit rien pour une manche jouée sur le pool de démonstration", async () => {
    // Les identifiants « demo- » n'existent dans aucune table : la clé
    // étrangère de quiz_attempt les refusait, et chaque duel de démo se
    // terminait donc sur une erreur.
    const before = (await db.select().from(quizSession).all()).length;
    const result = await submitSession("culture-generale", [
      { questionId: "demo-1", correct: true, confidence: "high" },
      { questionId: "demo-2", correct: false },
    ]);
    assert.equal(result, null);
    assert.equal((await db.select().from(quizSession).all()).length, before, "aucune session ne doit être créée");
  });

  it("écarte une manche mêlant démo et vraies questions plutôt que d'en garder la moitié", async () => {
    const result = await submitSession("cg-histoire", [
      { questionId: "cg-histoire-q2", correct: true },
      { questionId: "demo-3", correct: true },
    ]);
    assert.equal(result, null);
  });
});
