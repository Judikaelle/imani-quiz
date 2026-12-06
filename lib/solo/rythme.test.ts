import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { frappeDe, lectureDe } from "@/lib/duel/lecture";
import { LECTURES, rythmeRecevable, TEMPS_DE_REPONSE } from "./rythme";

/**
 * L'Entraînement se joue à son rythme.
 *
 * Il l'annonçait — « Seul, à ton rythme » — et imposait pourtant quinze
 * secondes par question, et un énoncé qui s'écrit à vingt caractères par
 * seconde, sans réglage (audit d'accessibilité du 20 novembre 2026). Chaque
 * séance porte maintenant son temps de réponse et sa vitesse de lecture,
 * choisis à sa création ; le serveur, qui date le départ de chaque question,
 * en tient compte.
 */
const JOUEUR = "demo:Lea|aaa111";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const enonceDe = async (questionId: string) => {
  const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
  return (await getQuestionsByIds([questionId])).get(questionId)!.question;
};
const ligne = (id: string) => db.select().from(soloSession).where(eq(soloSession.id, id)).get();

describe("le rythme d'une séance", () => {
  it("lit plus lentement l'énoncé, à la vitesse choisie", () => {
    const texte = "x".repeat(80);
    assert.ok(lectureDe(texte, 2) > lectureDe(texte) * 1.8, "deux fois plus lente, la lecture doit presque doubler");
    assert.equal(frappeDe(texte, 2), frappeDe(texte) * 2);
    assert.equal(lectureDe(texte, 1), lectureDe(texte));
  });

  it("n'accepte que les crans proposés", () => {
    assert.deepEqual(rythmeRecevable({ tempsDeReponse: 60, lecture: 200 }), { tempsDeReponse: 60, lecture: 200 });
    // Une requête fabriquée retombe sur le rythme par défaut, au lieu d'ouvrir une séance d'une heure.
    assert.deepEqual(rythmeRecevable({ tempsDeReponse: 3600, lecture: 5 }), { tempsDeReponse: TEMPS_DE_REPONSE[0], lecture: LECTURES[0].id });
    assert.deepEqual(rythmeRecevable(undefined), { tempsDeReponse: TEMPS_DE_REPONSE[0], lecture: LECTURES[0].id });
  });

  it("ouvre la séance avec son temps de réponse et sa lecture", async () => {
    const { creerSeance, lireSeance } = await import("./queries");
    const avant = Date.now();
    const { id } = await creerSeance(JOUEUR, { count: 3, theme: null, timerSeconds: 60, lecture: 200 });
    const seance = (await ligne(id))!;
    const attendu = lectureDe(await enonceDe(seance.questionIds[0]), 2);
    const avance = seance.questionStartedAt!.getTime() - avant;
    assert.ok(avance >= attendu - 1000 && avance <= attendu + 1500, `départ dans ${avance} ms, ${attendu} attendus`);

    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.timerSeconds, 60);
    assert.equal(etat.lecture, 2);
  });

  it("garde sa lecture à la question suivante", async () => {
    const { creerSeance, suivanteSolo } = await import("./queries");
    const { id } = await creerSeance(JOUEUR, { count: 3, theme: null, timerSeconds: 30, lecture: 150 });
    const avant = Date.now();
    await suivanteSolo(id, JOUEUR);
    const seance = (await ligne(id))!;
    const attendu = lectureDe(await enonceDe(seance.questionIds[1]), 1.5);
    const avance = seance.questionStartedAt!.getTime() - avant;
    assert.ok(avance >= attendu - 1000 && avance <= attendu + 1500, `départ dans ${avance} ms, ${attendu} attendus`);
  });

  it("rejoue des questions au rythme choisi", async () => {
    const { creerSeanceSurQuestions, lireSeance } = await import("./queries");
    const { id } = await creerSeanceSurQuestions(JOUEUR, ["demo-1", "demo-2"], { timerSeconds: 30, lecture: 150 });
    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.timerSeconds, 30);
    assert.equal(etat.lecture, 1.5);
  });

  it("attend la réponse sans limite : ni fermeture, ni saignée", async () => {
    const { creerSeance, engagerSolo, lireSeance, repondreSolo } = await import("./queries");
    const { id } = await creerSeance(JOUEUR, { count: 3, theme: null, timerSeconds: 0 });
    assert.deepEqual(rythmeRecevable({ tempsDeReponse: 0 }).tempsDeReponse, 0);
    // Dix minutes après le départ : bien au-delà de tout chrono et de toute grâce.
    db.update(soloSession).set({ questionStartedAt: new Date(Date.now() - 600_000) }).where(eq(soloSession.id, id)).run();
    const avant = (await lireSeance(id, JOUEUR))!;
    assert.equal(avant.timerSeconds, 0);
    assert.equal(avant.corrige, null, "la question ne se referme pas d'elle-même");

    const seance = (await ligne(id))!;
    const { getQuestionsByIds } = await import("@/lib/duel/question-pool");
    const question = (await getQuestionsByIds([seance.questionIds[0]])).get(seance.questionIds[0])!;
    await repondreSolo(id, JOUEUR, seance.questionIds[0], question.answer);
    await engagerSolo(id, JOUEUR, seance.questionIds[0], "certain");
    const apres = (await lireSeance(id, JOUEUR))!;
    assert.ok(apres.corrige, "la certitude ferme la question");
    assert.equal(apres.corrige.correct, true);
    assert.equal(apres.corrige.saignee, 0);
    assert.ok(apres.points > 0 && Number.isFinite(apres.points), `points : ${apres.points}`);
  });

  it("ne fait pas saigner une question laissée sans réponse, sans limite", async () => {
    const { scoreSeance } = await import("./scoring");
    // Une séance abandonnée : la question sans réponse comptait « la grâce
    // entière », soit l'infini moins l'infini — une saignée NaN.
    const bilan = scoreSeance(["a", "b"], [], () => Infinity);
    assert.equal(bilan.detail.get("a")!.saignee, 0);
    assert.equal(bilan.detail.get("a")!.retardMs, 0);
    assert.equal(bilan.points, 0);
  });

  it("garde le rythme d'avant pour les séances qui n'en ont pas choisi", async () => {
    const { creerSeance, lireSeance } = await import("./queries");
    const { id } = await creerSeance(JOUEUR, { count: 3, theme: null });
    const etat = (await lireSeance(id, JOUEUR))!;
    assert.equal(etat.timerSeconds, 15);
    assert.equal(etat.lecture, 1);
  });
});
