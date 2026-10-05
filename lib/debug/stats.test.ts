import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelMatch, duelSession, partie, partieReponse } from "@/lib/db/schema";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { creerPartie } from "@/lib/multi/salle";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { quizQuestion } from "@/lib/db/schema";
import { getCorpusStats, getJeuStats } from "./stats";

/**
 * Les chiffres « Parties » de l'onglet Corpus mesurent ce qu'ils annoncent.
 *
 * « duels créés » comptait chaque manche de Playoffs, les parties des comptes
 * de démonstration et celles du debug ; « de réussite » comptait les réponses
 * du bot ; et le multijoueur n'y figurait pas.
 *
 * Le duel est retiré depuis le 4 octobre 2026 : ses chiffres ne bougent plus,
 * mais ils se lisent toujours sur les lignes restées en base — d'où des
 * duels posés à la main, tels qu'ils y sont.
 */
let db: DrizzleDb;
let contentDb: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, contentDb, cleanup } = await useTestDb());
  await seedThemes([
    { slug: "cg-histoire", name: "Histoire", questions: 20 },
    { slug: "concept", name: "Concept", questions: 3 },
  ]);
});
after(() => cleanup());

let n = 0;
/** Un duel tel qu'il est resté en base. */
async function duelPose(hostUsername: string, options: { matchId?: string } = {}) {
  n++;
  const id = `duel-pose-${n}`;
  await db
    .insert(duelSession)
    .values({
      id,
      code: `DP${n}`,
      hostUsername,
      questionIds: ["cg-histoire-q0", "cg-histoire-q1", "cg-histoire-q2"],
      matchId: options.matchId ?? null,
      matchRound: options.matchId ? 1 : null,
    })
    .run();
  return { id, questionIds: ["cg-histoire-q0", "cg-histoire-q1", "cg-histoire-q2"] };
}

describe("getJeuStats", () => {
  it("ne compte comme duels ni les manches de Playoffs, ni les parties de démonstration", async () => {
    const avant = await getJeuStats();
    await db.insert(duelMatch).values({ id: "match-pose", code: "MP1", hostUsername: "pierre", themes: [null, null, null] }).run();
    await duelPose("pierre", { matchId: "match-pose" });
    await duelPose("demo:Léa|abc123");
    const apres = await getJeuStats();
    assert.equal(apres.duels, avant.duels);
    assert.equal(apres.playoffs, avant.playoffs + 1);
  });

  it("ne mêle pas les réponses du bot à la réussite des joueurs", async () => {
    const s = await duelPose("pierre");
    const id = s.id;
    const avant = await getJeuStats();
    await db
      .insert(duelAnswer)
      .values([
        { duelSessionId: id, username: "pierre", questionId: s.questionIds[0], correct: false, choice: "B", answeredAtMs: 900 },
        { duelSessionId: id, username: DUEL_BOT_USERNAME, questionId: s.questionIds[0], correct: true, choice: "A", answeredAtMs: 900 },
      ])
      .run();
    const apres = await getJeuStats();
    assert.equal(apres.reponses - avant.reponses, 1);
    assert.equal(apres.bonnesReponses - avant.bonnesReponses, 0);
  });

  it("compte les parties à plusieurs, et leurs réponses humaines", async () => {
    const avant = await getJeuStats();
    const { id } = await creerPartie("pierre", { count: 3, theme: "cg-histoire", bots: 1 });
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    await db
      .insert(partieReponse)
      .values([
        { partieId: id, username: "pierre", questionId: p.questionIds[0], correct: true, choice: "A", answeredAtMs: 900 },
        { partieId: id, username: "bot:rita", questionId: p.questionIds[0], correct: true, choice: "A", answeredAtMs: 900 },
      ])
      .run();
    const apres = await getJeuStats();
    assert.equal(apres.multi, avant.multi + 1);
    assert.equal(apres.reponses - avant.reponses, 1);
    assert.equal(apres.bonnesReponses - avant.bonnesReponses, 1);
  });
});

describe("getCorpusStats", () => {
  it("compte la culture générale, la seule que le jeu tire, et ce qui a un niveau", async () => {
    await contentDb.update(quizQuestion).set({ difficulty: "moyen" }).where(eq(quizQuestion.id, "cg-histoire-q0")).run();
    // Une question de fiche avec un niveau ne compte pas plus qu'une autre.
    await contentDb.update(quizQuestion).set({ difficulty: "facile" }).where(eq(quizQuestion.id, "concept-q0")).run();
    const corpus = await getCorpusStats();
    assert.equal(corpus.questions, 20);
    assert.equal(corpus.avecNiveau, 1);
  });
});
