import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { soloAnswer, soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";

/**
 * La pause arrête le chrono de l'Entraînement.
 *
 * Le menu de pause le laissait courir partout, et le disait : « Le chrono
 * continue de tourner — l'arbitrage est côté serveur ». C'est juste à
 * plusieurs, où d'autres jouent pendant qu'on s'arrête ; seul, il n'y a
 * personne à protéger, et l'Entraînement se dit « à ton rythme » (audit
 * d'accessibilité du 20 novembre 2026).
 *
 * Le serveur date le départ de la question : c'est donc lui qui retient
 * l'instant de la pause, et qui repousse le départ d'autant à la reprise.
 */
const JOUEUR = "demo:Lea|aaa111";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

async function seanceLancee() {
  const { creerSeance } = await import("./queries");
  const { id } = await creerSeance(JOUEUR, { count: 3, theme: null });
  const seance = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
  return { id, questionIds: seance.questionIds };
}

const unChoix = async (questionId: string) => {
  const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
  return (await getQuestionsByIds([questionId])).get(questionId)!.choices![0];
};

/** La question est partie depuis `ms`. */
const partieDepuis = (id: string, ms: number) =>
  db.update(soloSession).set({ questionStartedAt: new Date(Date.now() - ms) }).where(eq(soloSession.id, id)).run();

/** Fait comme si la pause en cours durait depuis `ms` : le départ et la pause reculent ensemble. */
async function pauseDepuis(id: string, ms: number) {
  const s = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
  await db
    .update(soloSession)
    .set({
      questionStartedAt: new Date(s.questionStartedAt!.getTime() - ms),
      pauseDepuis: new Date(s.pauseDepuis!.getTime() - ms),
    })
    .where(eq(soloSession.id, id))
    .run();
}

describe("la pause à l'entraînement", () => {
  it("fige le temps écoulé tant qu'elle dure", async () => {
    const { lireSeance, pauseSolo } = await import("./queries");
    const { id } = await seanceLancee();
    await partieDepuis(id, 3_000);
    await pauseSolo(id, JOUEUR);
    await pauseDepuis(id, 20_000);

    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.enPause, true);
    assert.ok(etat.questionElapsedMs! < 4_100, `vingt secondes de pause ont compté : ${etat.questionElapsedMs} ms écoulées`);
    assert.equal(etat.corrige, null, "une pause plus longue que le chrono a corrigé la question");
  });

  it("reprend là où elle s'était arrêtée", async () => {
    const { lireSeance, pauseSolo, reprendreSolo } = await import("./queries");
    const { id } = await seanceLancee();
    await partieDepuis(id, 3_000);
    await pauseSolo(id, JOUEUR);
    await pauseDepuis(id, 20_000);
    await reprendreSolo(id, JOUEUR);

    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.enPause, false);
    // Le départ est rangé à la seconde : la reprise arrondit en faveur de qui joue.
    assert.ok(etat.questionElapsedMs! > 1_500 && etat.questionElapsedMs! < 4_100, `${etat.questionElapsedMs} ms écoulées après la reprise`);
  });

  it("ne prend pas de réponse pendant la pause", async () => {
    const { pauseSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await partieDepuis(id, 3_000);
    await pauseSolo(id, JOUEUR);

    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    const ligne = await db
      .select()
      .from(soloAnswer)
      .where(and(eq(soloAnswer.soloSessionId, id), eq(soloAnswer.questionId, questionIds[0])))
      .get();
    assert.equal(ligne, undefined, "le menu couvre l'écran : rien ne s'y joue");
  });

  it("ne s'ouvre pas sur une question déjà engagée", async () => {
    const { engagerSolo, lireSeance, pauseSolo, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await partieDepuis(id, 3_000);
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await engagerSolo(id, JOUEUR, questionIds[0], "certain");
    await pauseSolo(id, JOUEUR);

    assert.equal((await lireSeance(id, JOUEUR))!.enPause, false, "rien ne court plus : il n'y a rien à arrêter");
  });

  it("se lève à la question suivante", async () => {
    const { lireSeance, pauseSolo, suivanteSolo } = await import("./queries");
    const { id } = await seanceLancee();
    await partieDepuis(id, 3_000);
    await pauseSolo(id, JOUEUR);
    await suivanteSolo(id, JOUEUR);

    assert.equal((await lireSeance(id, JOUEUR))!.enPause, false);
  });
});
