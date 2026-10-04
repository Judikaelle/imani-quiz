import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession, partie, partieReponse, quizAttempt, quizSession } from "@/lib/db/schema";
import { createDuel, joinDuel } from "@/lib/duel/queries";
import { creerPartie, rejoindrePartie } from "@/lib/multi/salle";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { ecrireSeanceHyphe, envoyerMesStats } from "./envoi";

const HOST = "pierre";
const GUEST = "tony";

let db: DrizzleDb;
let contenu: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, contentDb: contenu, cleanup } = await useTestDb());
  await seedThemes([{ slug: "cg-histoire", name: "Histoire", questions: 12 }]);
});

after(() => cleanup());

const seances = async () => (await contenu.select().from(quizSession).all()).length;

/** Un duel fini, où l'hôte a répondu juste à la première question seulement. */
async function duelFini(options: { debug?: boolean } = {}) {
  const { id } = await createDuel(HOST, { count: 3, theme: "cg-histoire" });
  await joinDuel((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.code, GUEST);
  const session = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
  await db
    .insert(duelAnswer)
    .values({ duelSessionId: id, username: HOST, questionId: session.questionIds[0], correct: true, choice: "A", answeredAtMs: 800, confidence: "high" })
    .run();
  await db.update(duelSession).set({ status: "finished", debug: options.debug ?? false }).where(eq(duelSession.id, id)).run();
  return id;
}

describe("envoyerMesStats — une partie, une séance chez Hyphe", () => {
  it("n'envoie qu'une fois, même quand l'écran de fin est rouvert", async () => {
    // Rouvrir un duel depuis « Mes parties », ou recharger sa page, renvoyait
    // la séance : Hyphe comptait la même partie autant de fois.
    const id = await duelFini();
    const avant = await seances();
    await envoyerMesStats("duel", id, HOST);
    await envoyerMesStats("duel", id, HOST);
    await Promise.all([envoyerMesStats("duel", id, HOST), envoyerMesStats("duel", id, HOST)]);
    assert.equal(await seances(), avant + 1);
  });

  it("relit les réponses corrigées par le serveur — une par question, fausse si elle manque", async () => {
    const id = await duelFini();
    const envoi = await envoyerMesStats("duel", id, HOST);
    assert.ok(envoi);
    assert.equal(envoi.total, 3);
    assert.equal(envoi.score, 1);
    const tentatives = await contenu.select().from(quizAttempt).where(eq(quizAttempt.sessionId, envoi.id)).all();
    assert.equal(tentatives.filter((t) => t.confidence === "high").length, 1);
  });

  it("n'envoie que les parties de Pierre : celles de Tony restent dans le jeu", async () => {
    // La base de contenu est celle de Pierre, et quiz_session ne dit pas qui
    // a répondu : la séance de Tony y entrait comme si Pierre l'avait jouée.
    const id = await duelFini();
    const avant = await seances();
    assert.equal(await envoyerMesStats("duel", id, GUEST), null);
    await envoyerMesStats("duel", id, HOST);
    assert.equal(await seances(), avant + 1);
  });

  it("n'envoie rien pour une partie en cours, ni pour celle d'un autre", async () => {
    const { id } = await createDuel(HOST, { count: 3, theme: "cg-histoire" });
    const avant = await seances();
    assert.equal(await envoyerMesStats("duel", id, HOST), null, "pas encore finie");
    assert.equal(await envoyerMesStats("duel", await duelFini(), "mallory"), null, "pas la sienne");
    assert.equal(await seances(), avant);
  });

  it("n'envoie rien pour une partie fabriquée par le mode debug", async () => {
    const id = await duelFini({ debug: true });
    const avant = await seances();
    assert.equal(await envoyerMesStats("duel", id, HOST), null);
    assert.equal(await seances(), avant);
  });

  it("vaut aussi pour une partie à plusieurs", async () => {
    const { id, code } = await creerPartie(GUEST, { count: 3, theme: "cg-histoire" });
    await rejoindrePartie(code, HOST);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: HOST, questionId: p.questionIds[1], correct: true, choice: "A", answeredAtMs: 900 })
      .run();
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();

    const avant = await seances();
    const envoi = await envoyerMesStats("partie", id, HOST);
    await envoyerMesStats("partie", id, HOST);
    assert.equal(await envoyerMesStats("partie", id, GUEST), null, "l'hôte n'envoie pas pour autant");
    assert.equal(await seances(), avant + 1);
    assert.equal(envoi?.score, 1);
  });

  it("n'envoie rien pour un compte de démonstration, même entré par code dans une vraie partie", async () => {
    // Le mot de passe démo circule chez les testeurs, et le code d'une partie
    // réelle suffit à y entrer : seules les questions de démo étaient
    // filtrées, et la séance d'un inconnu partait dans les statistiques de
    // Hyphe. quiz_session ne porte pas d'auteur — rien ne permet de l'en
    // retirer ensuite. Même son prénom d'affichage ne lui ouvre pas la porte.
    const demo = "demo:Pierre|a3f21c";
    const { id, code } = await creerPartie(HOST, { count: 3, theme: "cg-histoire" });
    await rejoindrePartie(code, demo);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: demo, questionId: p.questionIds[0], correct: true, choice: "A", answeredAtMs: 900 })
      .run();
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();

    const avant = await seances();
    assert.equal(await envoyerMesStats("partie", id, demo), null);
    assert.equal(await seances(), avant);
  });
});

describe("ecrireSeanceHyphe — l'historique de quiz partagé avec Hyphe", () => {
  it("enregistre une manche jouée sur de vraies questions", async () => {
    const result = await ecrireSeanceHyphe("cg-histoire", [
      { questionId: "cg-histoire-q0", correct: true, confidence: "high" },
      { questionId: "cg-histoire-q1", correct: false },
    ]);
    assert.ok(result);
    assert.equal(result.score, 1);
    assert.equal(result.total, 2);
    const attempts = await contenu.select().from(quizAttempt).where(eq(quizAttempt.sessionId, result.id)).all();
    assert.equal(attempts.length, 2);
    assert.equal(attempts.find((a) => a.questionId === "cg-histoire-q0")?.confidence, "high");
  });

  it("n'écrit rien pour une manche jouée sur le pool de démonstration", async () => {
    // Les identifiants « demo- » n'existent dans aucune table : la clé
    // étrangère de quiz_attempt les refusait, et chaque duel de démo se
    // terminait donc sur une erreur.
    const avant = await seances();
    const result = await ecrireSeanceHyphe("culture-generale", [
      { questionId: "demo-1", correct: true, confidence: "high" },
      { questionId: "demo-2", correct: false },
    ]);
    assert.equal(result, null);
    assert.equal(await seances(), avant, "aucune session ne doit être créée");
  });

  it("part en un seul aller-retour, sans transaction interactive", async () => {
    // Une transaction interactive tenait le verrou d'écriture de la base de
    // Hyphe pendant un aller-retour par question, et toute la table l'ouvrait
    // au même instant, dès le récapitulatif.
    const client = (contenu as unknown as { $client: Record<"batch" | "transaction" | "execute", (...args: unknown[]) => unknown> })
      .$client;
    const originaux = { batch: client.batch, transaction: client.transaction, execute: client.execute };
    const appels: string[] = [];
    for (const nom of ["batch", "transaction", "execute"] as const) {
      client[nom] = (...args: unknown[]) => {
        appels.push(nom);
        return originaux[nom].apply(client, args);
      };
    }
    try {
      const result = await ecrireSeanceHyphe("cg-histoire", [
        { questionId: "cg-histoire-q3", correct: true },
        { questionId: "cg-histoire-q4", correct: false },
        { questionId: "cg-histoire-q5", correct: true, confidence: "low" },
      ]);
      assert.ok(result);
    } finally {
      Object.assign(client, originaux);
    }
    assert.deepEqual(appels, ["batch"]);
  });

  it("n'écrit rien du tout si une réponse est refusée", async () => {
    // Le lot est atomique, comme l'était la transaction : une séance sans ses
    // réponses fausserait les statistiques de Hyphe.
    const avant = await seances();
    await assert.rejects(
      ecrireSeanceHyphe("cg-histoire", [
        { questionId: "cg-histoire-q6", correct: true },
        { questionId: "question-inconnue", correct: true },
      ]),
    );
    assert.equal(await seances(), avant, "une séance est restée sans ses réponses");
  });

  it("écarte une manche mêlant démo et vraies questions plutôt que d'en garder la moitié", async () => {
    const result = await ecrireSeanceHyphe("cg-histoire", [
      { questionId: "cg-histoire-q2", correct: true },
      { questionId: "demo-3", correct: true },
    ]);
    assert.equal(result, null);
  });
});
