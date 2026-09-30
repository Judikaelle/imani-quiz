import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq, sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { CHRONO_ACTUEL } from "./chrono";

/**
 * La version du chrono, posée sur chaque partie — et seulement sur les nouvelles.
 *
 * Aucun score n'est enregistré : l'historique, le bilan et les Playoffs
 * rejouent le barème à la lecture, avec le chrono de la partie. Quand le
 * chrono a cessé de s'étirer sur les questions longues, le changer pour
 * toutes aurait réécrit les scores de toutes les parties déjà jouées. Chaque
 * partie porte donc sa version (`questionTimerSeconds`, lib/duel/scoring.ts),
 * et ces deux tests tiennent les deux moitiés de la promesse.
 */
const JOUEUR = "demo:Lea|aaa111";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

describe("la version du chrono de chaque partie", () => {
  it("est posée sur toute partie créée aujourd'hui, dans les trois modes", async () => {
    const { creerSeance } = await import("@/lib/solo/queries");
    const { createDuel } = await import("./creation");
    const { creerPartie } = await import("@/lib/multi/salle");

    const seance = await creerSeance(JOUEUR, { count: 3, theme: null });
    const duel = await createDuel(JOUEUR);
    const salle = await creerPartie(JOUEUR);

    const versionDe = {
      seance: (await db.select().from(soloSession).where(eq(soloSession.id, seance.id)).get())?.chronoVersion,
      duel: (await db.select().from(duelSession).where(eq(duelSession.id, duel.id)).get())?.chronoVersion,
      partie: (await db.select().from(partie).where(eq(partie.id, salle.id)).get())?.chronoVersion,
    };
    assert.deepEqual(versionDe, { seance: CHRONO_ACTUEL, duel: CHRONO_ACTUEL, partie: CHRONO_ACTUEL });
  });

  it("relit un duel d'avant avec le chrono qu'il a eu : son score ne bouge pas", async () => {
    // Ce que la version protège. Un duel joué avant le déploiement : une
    // question courte bien jouée — la saignée ne prend que ce qui est déjà
    // acquis —, puis une question longue (17 s pour une base de 15) dont la
    // certitude est posée à 18 s : une seconde après SON chrono, trois après
    // le chrono réglé. Relu au chrono réglé, il perdrait un point de saignée
    // qu'il n'a jamais perdu — dans l'historique comme dans le bilan.
    const { createDuel } = await import("./creation");
    const { listDuelHistory } = await import("./history");
    const { getDuelBilan } = await import("./bilan");
    const { questionTimerSeconds, scoreDuel } = await import("./scoring");
    const { getQuestionsByIds } = await import("./question-pool");
    const HOTE = "demo:Relu|ddd444";
    const INVITE = "demo:Tony|bbb222";
    const LONGUE = "demo-21";
    const COURTE = "demo-1";

    const { id } = await createDuel(HOTE);
    await db
      .update(duelSession)
      .set({ status: "finished", guestUsername: INVITE, questionIds: [COURTE, LONGUE], chronoVersion: null })
      .where(eq(duelSession.id, id))
      .run();
    await db
      .insert(duelAnswer)
      .values([
        { duelSessionId: id, username: HOTE, questionId: COURTE, correct: true, choice: "A", confidence: "certain", answeredAtMs: 4_000, stakedAtMs: 5_000 },
        { duelSessionId: id, username: HOTE, questionId: LONGUE, correct: true, choice: "A", confidence: "certain", answeredAtMs: 8_000, stakedAtMs: 18_000 },
      ])
      .run();

    const ligne = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
    const reponses = await db.select().from(duelAnswer).where(eq(duelAnswer.duelSessionId, id)).all();
    const questions = await getQuestionsByIds([COURTE, LONGUE]);
    const scoreAvec = (limitFor: (qid: string) => number) =>
      scoreDuel(ligne.questionIds, HOTE, INVITE, reponses, limitFor).host;
    const joue = scoreAvec((qid) => questionTimerSeconds(questions.get(qid) ?? null, ligne) * 1000);
    const regle = scoreAvec(() => ligne.timerSeconds * 1000);
    assert.notEqual(joue.points, regle.points, "prémisse : la question n'est pas assez longue pour que ce test morde");
    const saigneeJouee = [...joue.perQuestion.values()].reduce((n, q) => n + q.saignee, 0);
    const saigneeRelue = [...regle.perQuestion.values()].reduce((n, q) => n + q.saignee, 0);
    assert.notEqual(saigneeJouee, saigneeRelue, "prémisse : les deux chronos donnent la même saignée");

    const [historique] = await listDuelHistory(HOTE);
    assert.equal(historique?.myScore, joue.points, "l'historique a relu un duel d'avant au chrono réglé");
    const bilan = await getDuelBilan(HOTE);
    assert.equal(Math.abs(bilan.ventilation.saignee), saigneeJouee, "le bilan a relu un duel d'avant au chrono réglé");
  });

  it("reste nulle sur les parties d'avant : la base ne l'écrit pas d'elle-même", async () => {
    // Une ligne écrite sans la colonne, comme toutes celles d'avant la
    // migration. Un DEFAULT dans la base l'aurait remplie — et toutes les
    // parties déjà jouées auraient été relues au nouveau chrono.
    await db.run(sql`INSERT INTO solo_session (id, username, question_ids) VALUES ('seance-d-avant', ${JOUEUR}, '[]')`);
    await db.run(
      sql`INSERT INTO duel_session (id, code, host_username, question_ids) VALUES ('duel-d-avant', 'AVANT', ${JOUEUR}, '[]')`,
    );
    await db.run(sql`INSERT INTO partie (id, code, host_username, question_ids) VALUES ('partie-d-avant', 'AVAN2', ${JOUEUR}, '[]')`);

    assert.equal((await db.select().from(soloSession).where(eq(soloSession.id, "seance-d-avant")).get())?.chronoVersion, null);
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, "duel-d-avant")).get())?.chronoVersion, null);
    assert.equal((await db.select().from(partie).where(eq(partie.id, "partie-d-avant")).get())?.chronoVersion, null);
  });
});
