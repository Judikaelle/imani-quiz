import { eq } from "drizzle-orm";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, questionTraduction, soloAnswer, soloSession } from "@/lib/db/schema";
import { listDuelMistakes } from "@/lib/duel/history";
import { DEMO_QUESTIONS, questionDeDemo } from "@/lib/duel/demo-questions";
import { viderCacheQuestions } from "@/lib/duel/cache-questions";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { viderLeCorpus } from "@/lib/quiz/cache-corpus";
import { lireEtatDePartie } from "@/lib/multi/etat";
import { creerPartie, lancerPartie, rejoindrePartie } from "@/lib/multi/salle";
import { creerSeance, lireSeance } from "@/lib/solo/queries";
import { getQuestionsByIds, lotHorsPartie, pickDuelQuestions } from "./question-pool";

let db: DrizzleDb;
let contentDb: DrizzleDb;
let cleanup: () => void;

const THEME = "cg-langues";
const id = (i: number) => `${THEME}-q${i}`;

/** Six questions : 0-2 traduites, 3 à adapter, 4-5 sans traduction. */
before(async () => {
  ({ db, contentDb, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Langues", questions: 6, explanation: "Explication.", mnemonic: "Astuce." }]);
  const traduite = (i: number, statut: "traduite" | "a-adapter" = "traduite") => ({
    questionId: id(i),
    langue: "en",
    statut,
    raison: statut === "a-adapter" ? "jeu de mots" : null,
    question: `English question ${i}?`,
    choices: ["Yes", "No", "Maybe", "Never"],
    answer: "Yes",
    choiceNotes: { No: "Not quite." },
    explanation: "Explanation.",
    mnemonic: i === 0 ? "Hook." : null,
    lot: "lot-001",
  });
  await contentDb.insert(questionTraduction).values([traduite(0), traduite(1), traduite(2), traduite(3, "a-adapter")]).run();
  viderLeCorpus();
});

after(() => cleanup());

describe("une question lue en anglais", () => {
  it("prend l'énoncé, les propositions, la réponse, les notes, l'explication et l'astuce traduits", async () => {
    viderCacheQuestions();
    const q = (await getQuestionsByIds([id(0)], "en")).get(id(0))!;
    assert.equal(q.question, "English question 0?");
    assert.deepEqual(q.choices, ["Yes", "No", "Maybe", "Never"]);
    assert.equal(q.answer, "Yes");
    assert.deepEqual(q.choiceNotes, { No: "Not quite." });
    assert.equal(q.explanation, "Explanation.");
    assert.equal(q.mnemonic, "Hook.");
  });

  it("n'emprunte pas l'astuce française quand la traduction n'en a pas", async () => {
    // Une astuce française sous une question anglaise : du français à l'écran.
    viderCacheQuestions();
    assert.equal((await getQuestionsByIds([id(1)], "en")).get(id(1))!.mnemonic, null);
  });

  it("reste en français sans traduction, et en français quand on la demande en français", async () => {
    viderCacheQuestions();
    assert.equal((await getQuestionsByIds([id(4)], "en")).get(id(4))!.question, "Langues — question 4 ?");
    assert.equal((await getQuestionsByIds([id(0)], "fr")).get(id(0))!.question, "Langues — question 0 ?");
    assert.equal((await getQuestionsByIds([id(0)])).get(id(0))!.question, "Langues — question 0 ?");
  });

  it("ne mélange pas les langues dans le cache", async () => {
    // Le cache garde une minute ce qu'on a lu : une partie française qui vient
    // de lire la question ne doit pas la servir en français à une partie
    // anglaise, ni l'inverse.
    viderCacheQuestions();
    await getQuestionsByIds([id(2)], "fr");
    assert.equal((await getQuestionsByIds([id(2)], "en")).get(id(2))!.question, "English question 2?");
    assert.equal((await getQuestionsByIds([id(2)], "fr")).get(id(2))!.question, "Langues — question 2 ?");
  });
});

describe("le tirage d'une partie en anglais", () => {
  it("ne tire que les questions traduites — ni celles à adapter, ni celles qui n'ont pas de traduction", async () => {
    for (let essai = 0; essai < 10; essai++) {
      const tire = await pickDuelQuestions(6, "qcm", THEME, [], "en");
      assert.deepEqual([...tire].sort(), [id(0), id(1), id(2)]);
    }
  });

  it("tire tout le thème en français", async () => {
    assert.equal((await pickDuelQuestions(6, "qcm", THEME)).length, 6);
  });

  it("rallonge une partie en anglais avec des questions traduites seulement", async () => {
    assert.deepEqual([...(await lotHorsPartie(10, "qcm", THEME, [id(0)], "en"))].sort(), [id(1), id(2)]);
  });
});

const ANGLAISES = new Set(["English question 0?", "English question 1?", "English question 2?"]);

describe("une partie ouverte en anglais", () => {
  it("une séance d'Entraînement garde sa langue, et se joue dans celle-ci", async () => {
    const { id } = await creerSeance("lea", { count: 3, theme: THEME, langue: "en" });
    const ligne = await db.select().from(soloSession).where(eq(soloSession.id, id)).get();
    assert.equal(ligne!.langue, "en");
    const etat = await lireSeance(id, "lea");
    assert.ok(ANGLAISES.has(etat!.question!.question), etat!.question!.question);
  });

  it("une séance ouverte sans langue reste en français, comme celles d'avant", async () => {
    const { id } = await creerSeance("lea", { count: 3, theme: THEME });
    assert.equal((await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!.langue, "fr");
    assert.match((await lireSeance(id, "lea"))!.question!.question, /^Langues — question/);
  });

  it("un salon prend la langue de l'hôte, et toute la table la lit", async () => {
    const { id, code } = await creerPartie("lea", { count: 3, theme: THEME }, "en");
    assert.equal((await db.select().from(partie).where(eq(partie.id, id)).get())!.langue, "en");
    await rejoindrePartie(code, "tom");
    await lancerPartie(id, "lea");
    for (const lecteur of ["lea", "tom"]) {
      const etat = await lireEtatDePartie(id, lecteur);
      assert.ok(ANGLAISES.has(etat!.question!.question), `${lecteur} : ${etat!.question!.question}`);
    }
  });
});

describe("une erreur faite en anglais", () => {
  it("se relit en anglais, avec la note de la proposition choisie", async () => {
    // Le choix enregistré est un texte de la langue de la partie : relu en
    // français, la question changerait de langue et la note ne se trouverait
    // plus.
    const { id: seance } = await creerSeance("zoe", { count: 1, theme: THEME, langue: "en" });
    const questionId = (await db.select().from(soloSession).where(eq(soloSession.id, seance)).get())!.questionIds[0];
    await db.insert(soloAnswer).values({ soloSessionId: seance, questionId, correct: false, choice: "No", confidence: "high", answeredAtMs: 0 }).run();
    const [erreur] = await listDuelMistakes("zoe");
    assert.ok(ANGLAISES.has(erreur.question), erreur.question);
    assert.equal(erreur.answer, "Yes");
    assert.equal(erreur.choiceNote, "Not quite.");
  });
});

describe("les questions de démonstration", () => {
  it("existent dans chaque langue, la bonne réponse au même rang qu'en français", () => {
    // Les propositions ne sont pas mélangées dans ce pool : un rang qui
    // glisse en traduisant ferait juger juste la mauvaise.
    for (const [fr, en] of DEMO_QUESTIONS.flatMap((q) => [[q, questionDeDemo(q, "en")], [q, questionDeDemo(q, "es")]])) {
      assert.notEqual(en.question, fr.question, `${fr.id} n'est pas traduite`);
      assert.equal(en.choices!.length, fr.choices!.length, fr.id);
      assert.equal(en.choices!.indexOf(en.answer), fr.choices!.indexOf(fr.answer), fr.id);
      assert.equal(Boolean(en.mnemonic), Boolean(fr.mnemonic), `${fr.id} : astuce perdue ou inventée`);
    }
  });

  it("une partie de démonstration en anglais se lit en anglais", async () => {
    viderCacheQuestions();
    assert.equal((await getQuestionsByIds(["demo-2"], "en")).get("demo-2")!.question, "How many sides does a hexagon have?");
    assert.equal((await getQuestionsByIds(["demo-2"])).get("demo-2")!.question, "Combien de côtés a un hexagone ?");
  });
});
