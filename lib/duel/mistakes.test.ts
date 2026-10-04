import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { poserPartie } from "@/lib/test-support/parties";
import type { Confidence } from "@/lib/quiz/confidence";
import { listDuelMistakes } from "./history";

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
 * Une partie à deux, finie, où `MOI` répond juste ou faux question par
 * question, et `AUTRE` juste partout. C'était un duel joué de bout en bout,
 * jusqu'au retrait du duel : « Mes erreurs » lit toutes les parties.
 */
let suivante = 0;
async function partieJouee(justes: boolean[], mise: Confidence = "medium", theme = "cg-qcm"): Promise<string[]> {
  const questionIds = justes.map(() => `${theme}-q${suivante++}`);
  await poserPartie(db, {
    joueurs: [{ username: MOI }, { username: AUTRE }],
    questionIds,
    reponses: questionIds.flatMap((questionId, i) => [
      { username: MOI, questionId, correct: justes[i], confidence: mise },
      { username: AUTRE, questionId, correct: true },
    ]),
  });
  return questionIds;
}

describe("le journal des erreurs", () => {
  it("ne retient que les questions ratées, avec de quoi les retenir", async () => {
    // "A" est la bonne réponse du thème semé ; une erreur répond "B".
    await partieJouee([false, true, false]);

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
    await partieJouee([false], "certain");

    const erreurs = await listDuelMistakes(MOI);
    assert.equal(erreurs[0].confidence, "certain");
  });

  it("ne montre pas les erreurs des autres", async () => {
    const erreurs = await listDuelMistakes(AUTRE);
    assert.deepEqual(erreurs, [], "l'adversaire a répondu juste partout");
  });

  it("compte les rechutes et éteint les erreurs corrigées", async () => {
    // Un thème à part, pour que le compte ne dépende pas des parties ci-dessus.
    await seedThemes([{ slug: "cg-bis", name: "Bis", questions: 2 }]);
    const [rechute, corrigee] = ["cg-bis-q0", "cg-bis-q1"];
    const deuxQuestions = (moi: [boolean, boolean], mise: Confidence) =>
      poserPartie(db, {
        joueurs: [{ username: MOI }, { username: AUTRE }],
        questionIds: [rechute, corrigee],
        reponses: [
          { username: MOI, questionId: rechute, correct: moi[0], confidence: mise },
          { username: MOI, questionId: corrigee, correct: moi[1], confidence: mise },
          { username: AUTRE, questionId: rechute, correct: true },
          { username: AUTRE, questionId: corrigee, correct: true },
        ],
      });

    await deuxQuestions([false, false], "low");
    // Deuxième rencontre : on retombe sur la première, on rattrape la seconde.
    await deuxQuestions([false, true], "medium");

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
