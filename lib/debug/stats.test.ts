import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, partieReponse } from "@/lib/db/schema";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { createDuelMatch } from "@/lib/duel/match";
import { createDuel } from "@/lib/duel/queries";
import { creerPartie } from "@/lib/multi/salle";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { getJeuStats } from "./stats";

/**
 * Les chiffres « Parties » de l'onglet Corpus mesurent ce qu'ils annoncent.
 *
 * « duels créés » comptait chaque manche de Playoffs, les parties des comptes
 * de démonstration et celles du debug ; « de réussite » comptait les réponses
 * du bot ; et le multijoueur n'y figurait pas.
 */
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([{ slug: "cg-histoire", name: "Histoire", questions: 20 }]);
});
after(() => cleanup());

describe("getJeuStats", () => {
  it("ne compte comme duels ni les manches de Playoffs, ni les parties de démonstration", async () => {
    const avant = await getJeuStats();
    await createDuelMatch("pierre", { maxRounds: 3, roundQuestions: 3 });
    await createDuel("demo:Léa|abc123", { count: 3 });
    const apres = await getJeuStats();
    assert.equal(apres.duels, avant.duels);
    assert.equal(apres.playoffs, avant.playoffs + 1);
  });

  it("ne mêle pas les réponses du bot à la réussite des joueurs", async () => {
    const { id } = await createDuel("pierre", { count: 3, theme: "cg-histoire" });
    const s = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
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
