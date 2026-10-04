import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { soloAnswer } from "@/lib/db/schema";
import { reponsesDe } from "@/lib/stats/reponses";
import { useTestDb } from "@/lib/test-support/db";
import { creerSeanceSurQuestions, listerSeances } from "./queries";

/**
 * Une question jouée depuis le mode debug.
 *
 * « Jouer cette question » ouvrait un duel contre le bot, marqué debug, et
 * tenu hors de tout ce qui parle de soi. Il ouvre une séance d'Entraînement
 * depuis le retrait du duel : sans la même marque, chaque question regardée
 * depuis l'onglet Corpus compterait dans Mes erreurs, la calibration et ce
 * qu'on retient — et s'afficherait parmi ses séances.
 */
const JOUEUR = "pierre";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

/** Une séance d'une question, répondue de travers avec aplomb. */
async function seanceRepondue(options: { debug?: boolean }) {
  const { id } = await creerSeanceSurQuestions(JOUEUR, ["demo-1"], options);
  await db
    .insert(soloAnswer)
    .values({ soloSessionId: id, questionId: "demo-1", correct: false, choice: "Sydney", answeredAtMs: 900, confidence: "certain" })
    .run();
  return id;
}

describe("une question jouée depuis le debug", () => {
  let normale: string;
  let deDebug: string;
  before(async () => {
    normale = await seanceRepondue({});
    deDebug = await seanceRepondue({ debug: true });
  });

  it("ne compte pas parmi les réponses qui parlent de soi", async () => {
    const lues = await reponsesDe(db, JOUEUR);
    assert.equal(lues.length, 1, "la réponse donnée depuis le debug a été comptée");
  });

  it("ne s'affiche pas parmi les séances", async () => {
    const ids = (await listerSeances(JOUEUR)).map((s) => s.id);
    assert.ok(ids.includes(normale), "la séance ordinaire a disparu");
    assert.ok(!ids.includes(deDebug), "la séance de debug est listée");
  });
});
