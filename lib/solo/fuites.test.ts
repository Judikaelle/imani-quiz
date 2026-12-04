import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";

/**
 * Ce qu'une séance d'entraînement laisse voir AVANT d'avoir répondu.
 *
 * Audit du 1er décembre 2026 : le récap (`/solo/<id>/recap`) s'ouvrait en
 * pleine séance et donnait les réponses de toutes les questions, à venir
 * comprises ; et l'Historique › Questions affichait la question en cours,
 * juste ou faux, dès qu'une proposition était touchée — avant l'annonce de
 * la certitude, quand on peut encore changer de choix.
 */
const JOUEUR = "demo:Lea|fuites";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

async function seanceLancee(count = 3, qui = JOUEUR) {
  const { creerSeance } = await import("./queries");
  const { id } = await creerSeance(qui, { count, theme: null });
  const seance = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
  return { id, questionIds: seance.questionIds };
}

const unChoix = async (questionId: string) => {
  const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
  return (await getQuestionsByIds([questionId])).get(questionId)!.choices![0];
};

describe("le récap d'une séance en cours", () => {
  it("ne donne aucune question encore à jouer", async () => {
    const { recapSeance } = await import("./queries");
    const { id } = await seanceLancee();
    const recap = await recapSeance(id, JOUEUR);
    assert.ok(recap);
    assert.deepEqual(
      recap.lignes.map((l) => l.question.id),
      [],
      "rien n'est encore joué : rien ne se corrige",
    );
  });

  it("ne donne pas la question à l'écran tant que la certitude n'est pas annoncée", async () => {
    const { recapSeance, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    const recap = (await recapSeance(id, JOUEUR))!;
    assert.deepEqual(recap.lignes.map((l) => l.question.id), []);
  });

  it("donne ce qui est réglé, et rien d'autre", async () => {
    const { engagerSolo, recapSeance, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await engagerSolo(id, JOUEUR, questionIds[0], "unsure");
    const recap = (await recapSeance(id, JOUEUR))!;
    assert.deepEqual(recap.lignes.map((l) => l.question.id), [questionIds[0]]);
  });

  it("donne tout une fois la séance finie", async () => {
    const { recapSeance } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    await db.update(soloSession).set({ finishedAt: new Date(), currentIndex: questionIds.length - 1 }).where(eq(soloSession.id, id));
    const recap = (await recapSeance(id, JOUEUR))!;
    assert.deepEqual(recap.lignes.map((l) => l.question.id), questionIds);
  });
});

describe("l'Historique pendant une séance", () => {
  // Un joueur à lui : le lot de démonstration a peu de questions, et une
  // séance d'un autre test de ce fichier tirait parfois la même, déjà réglée
  // — le test échouait alors au hasard du tirage (4 décembre 2026).
  it("ne montre pas une proposition touchée avant l'annonce de la certitude", async () => {
    const { repondreSolo } = await import("./queries");
    const { reponsesDe } = await import("@/lib/stats/reponses");
    const QUI = "demo:Seule|his001";
    const { id, questionIds } = await seanceLancee(3, QUI);
    await repondreSolo(id, QUI, questionIds[0], await unChoix(questionIds[0]));
    const vues = (await reponsesDe(db, QUI)).map((r) => r.questionId);
    assert.ok(!vues.includes(questionIds[0]), "la question en cours se lit avant d'être réglée");
  });

  it("la montre une fois la certitude annoncée", async () => {
    const { engagerSolo, repondreSolo } = await import("./queries");
    const { reponsesDe } = await import("@/lib/stats/reponses");
    const { id, questionIds } = await seanceLancee();
    await repondreSolo(id, JOUEUR, questionIds[0], await unChoix(questionIds[0]));
    await engagerSolo(id, JOUEUR, questionIds[0], "unsure");
    const vues = (await reponsesDe(db, JOUEUR)).map((r) => r.questionId);
    assert.ok(vues.includes(questionIds[0]));
  });
});

describe("« Question suivante » martelé", () => {
  // Parcours de comportement du 2 décembre 2026 : huit clics rapides sur
  // « Question suivante » menaient au bilan, 0 sur 5. Les gestes se mettent
  // en file (solo-play.tsx) et chacun avançait d'une question, répondue ou non.
  it("n'avance que depuis la question où l'on a cliqué", async () => {
    const { suivanteSolo } = await import("./queries");
    const { id } = await seanceLancee(5);
    for (let k = 0; k < 4; k++) await suivanteSolo(id, JOUEUR, 0);
    const seance = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
    assert.equal(seance.currentIndex, 1);
    assert.equal(seance.finishedAt, null);
  });
});

describe("le choix fait, après un rechargement", () => {
  // Parcours de comportement du 2 décembre 2026 : la proposition touchée vivait
  // dans la mémoire de l'écran seule. Rechargée, la page l'oubliait — alors que
  // le serveur l'a écrite — et la certitude ne s'offrait plus.
  it("revient avec l'état de la séance, sans dire s'il est juste", async () => {
    const { lireSeance, repondreSolo } = await import("./queries");
    const { id, questionIds } = await seanceLancee();
    const choix = await unChoix(questionIds[0]);
    await repondreSolo(id, JOUEUR, questionIds[0], choix);
    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.monChoix, choix);
    assert.equal(etat.corrige, null);
  });
});
