import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import type { Confidence } from "@/lib/quiz/confidence";
import { listDuelMistakes } from "./history";
import { createDuel, joinDuel, refereeDuel, setDuelConfidence, setDuelReady, submitDuelAnswer } from "./queries";

const MOI = "pierre";
const AUTRE = "tony";

let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    {
      slug: "cg-qcm",
      name: "QCM",
      questions: 12,
      explanation: "Parce que c'est ainsi.",
      mnemonic: "A comme Attention.",
      choiceNotes: { B: "B est le piège classique." },
    },
  ]);
});

after(() => cleanup());

/**
 * Un duel joué jusqu'au bout, où `MOI` répond ce qu'on lui dit et `AUTRE`
 * répond juste. Rend les identifiants des questions, dans l'ordre joué.
 */
async function duelJoue(reponses: string[], mise: Confidence = "medium"): Promise<string[]> {
  const { id, code } = await createDuel(MOI, { count: reponses.length, theme: "cg-qcm" });
  await joinDuel(code, AUTRE);
  await setDuelReady(id, MOI);
  await setDuelReady(id, AUTRE);
  const [session] = await db.select({ questionIds: duelSession.questionIds }).from(duelSession).where(eq(duelSession.id, id)).all();
  for (const [i, questionId] of session.questionIds.entries()) {
    await submitDuelAnswer(id, MOI, questionId, reponses[i]);
    await setDuelConfidence(id, MOI, questionId, mise);
    await submitDuelAnswer(id, AUTRE, questionId, "A");
    await setDuelConfidence(id, AUTRE, questionId, "medium");
    // Depuis que l'arbitre est sorti de la lecture, c'est lui qui fait
    // tourner la question — sans cet appel, le duel reste sur la première.
    await refereeDuel(id);
  }
  return session.questionIds;
}

describe("le journal des erreurs", () => {
  it("ne retient que les questions ratées, avec de quoi les retenir", async () => {
    // "A" est la bonne réponse du thème semé ; "B" est donc une erreur.
    await duelJoue(["B", "A", "B"]);

    const erreurs = await listDuelMistakes(MOI);
    assert.equal(erreurs.length, 2, "deux réponses fausses, deux entrées");
    const premiere = erreurs[0];
    assert.equal(premiere.answer, "A");
    assert.equal(premiere.choice, "B", "ce qui a été répondu doit figurer, pas seulement le fait d'avoir eu faux");
    assert.equal(premiere.mnemonic, "A comme Attention.", "l'astuce est la raison d'être de cet écran");
    assert.equal(premiere.choiceNote, "B est le piège classique.", "la note vise la proposition choisie");
    assert.equal(premiere.explanation, "Parce que c'est ainsi.");
    assert.equal(premiere.times, 1);
    assert.equal(premiere.recovered, false);
  });

  it("retient avec quelle certitude l'erreur a été commise", async () => {
    // Une erreur annoncée haut est une croyance fausse, et c'est la plus
    // coûteuse : on ne la remet pas en question, donc elle ne se corrige pas
    // toute seule. Une erreur au hasard n'est qu'un trou. L'écran ne peut pas
    // les traiter différemment s'il ne les distingue pas.
    await duelJoue(["B"], "certain");

    const erreurs = await listDuelMistakes(MOI);
    assert.equal(erreurs[0].confidence, "certain");
  });

  it("ne montre pas les erreurs des autres", async () => {
    const erreurs = await listDuelMistakes(AUTRE);
    assert.deepEqual(erreurs, [], "l'adversaire a répondu juste partout");
  });

  it("compte les rechutes et éteint les erreurs corrigées", async () => {
    // Un thème à part, pour que le compte ne dépende pas des duels ci-dessus.
    await seedThemes([{ slug: "cg-bis", name: "Bis", questions: 2 }]);

    const premier = await createDuel(MOI, { count: 2, theme: "cg-bis" });
    await joinDuel(premier.code, AUTRE);
    await setDuelReady(premier.id, MOI);
    await setDuelReady(premier.id, AUTRE);
    const [s1] = await db.select({ questionIds: duelSession.questionIds }).from(duelSession).where(eq(duelSession.id, premier.id)).all();
    const [rechute, corrigee] = s1.questionIds;
    for (const q of s1.questionIds) {
      await submitDuelAnswer(premier.id, MOI, q, "B");
      await setDuelConfidence(premier.id, MOI, q, "low");
      await submitDuelAnswer(premier.id, AUTRE, q, "A");
      await setDuelConfidence(premier.id, AUTRE, q, "medium");
      await refereeDuel(premier.id);
    }

    // Deuxième rencontre : on retombe sur la première, on rattrape la seconde.
    const second = await createDuel(MOI, { count: 2, theme: "cg-bis" });
    await joinDuel(second.code, AUTRE);
    await setDuelReady(second.id, MOI);
    await setDuelReady(second.id, AUTRE);
    const [s2] = await db.select({ questionIds: duelSession.questionIds }).from(duelSession).where(eq(duelSession.id, second.id)).all();
    for (const q of s2.questionIds) {
      // On retombe sur la première, on rattrape la seconde.
      await submitDuelAnswer(second.id, MOI, q, q === rechute ? "B" : "A");
      await setDuelConfidence(second.id, MOI, q, "medium");
      await submitDuelAnswer(second.id, AUTRE, q, "A");
      await setDuelConfidence(second.id, AUTRE, q, "medium");
      await refereeDuel(second.id);
    }

    const erreurs = await listDuelMistakes(MOI);
    const parId = new Map(erreurs.map((e) => [e.questionId, e]));
    assert.equal(parId.get(rechute)?.times, 2, "deux passages à côté de la même question");
    assert.equal(parId.get(rechute)?.recovered, false);
    // Corrigée depuis : elle reste au journal — c'est ce qui montre qu'on a
    // appris — mais elle ne réclame plus la même attention.
    assert.equal(parId.get(corrigee)?.times, 1);
    assert.equal(parId.get(corrigee)?.recovered, true);
  });
});

describe("le corpus de démonstration", () => {
  it("porte des astuces, sans quoi l'écran ne montre jamais ce qu'il sait faire", async () => {
    const { DEMO_QUESTIONS } = await import("./demo-questions");
    const avecAstuce = DEMO_QUESTIONS.filter((q) => q.mnemonic);
    assert.ok(avecAstuce.length >= 10, `seulement ${avecAstuce.length} questions de démonstration ont une astuce`);
    // Une astuce posée dans le champ « explication » ne serait pas mise en
    // avant : c'est l'erreur qu'on a faite en les ajoutant.
    for (const q of avecAstuce) {
      assert.notEqual(q.mnemonic, q.explanation, `${q.id} : l'astuce a glissé dans l'explication`);
    }
  });
});
