import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieReponse, questionTraduction, quizQuestion } from "@/lib/db/schema";
import { viderCacheQuestions } from "@/lib/duel/cache-questions";
import { lireEtatDePartie } from "@/lib/multi/etat";
import { repondreMulti } from "@/lib/multi/jeu";
import { lireResolution } from "@/lib/multi/resolution";
import { creerPartie, lancerPartie, rejoindrePartie } from "@/lib/multi/salle";
import { viderLeCorpus } from "@/lib/quiz/cache-corpus";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { alignee, choixTraduit } from "./langue-du-lecteur";

/**
 * Pierre ouvre en français, Amy lit en anglais : la même partie, chaque écran
 * dans sa langue, et une seule réponse en base — celle de la langue de la partie.
 */

const THEME = "cg-tables";
// Le corpus n'a pas toujours la bonne en tête en français ; la traduction, si.
const FR = ["Koweït", "Oman", "Émirats", "Qatar"];
const EN = ["Emirates", "Kuwait", "Oman!", "Qatar!"];

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  let contentDb: DrizzleDb;
  ({ db, contentDb, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Tables", questions: 3 }]);
  await contentDb.update(quizQuestion).set({ choices: FR, answer: "Émirats", explanation: "En français." }).run();
  await contentDb
    .insert(questionTraduction)
    .values(
      [0, 1, 2].map((i) => ({
        questionId: `${THEME}-q${i}`,
        langue: "en",
        statut: "traduite" as const,
        question: `English ${i}?`,
        choices: EN,
        answer: "Emirates",
        explanation: "In English.",
        lot: "lot-001",
      })),
    )
    .run();
  viderLeCorpus();
  viderCacheQuestions();
});
after(() => cleanup());

async function lancee(mode: "classique" | "royale" = "classique") {
  const { id, code } = await creerPartie("pierre", { count: 3, theme: THEME, mode }, "fr");
  await rejoindrePartie(code, "amy");
  await lancerPartie(id, "pierre");
  await db.update(partie).set({ questionStartedAt: new Date(Date.now() - 1_000) }).where(eq(partie.id, id)).run();
  const questionId = (await db.select().from(partie).where(eq(partie.id, id)).get())!.questionIds[0];
  return { id, questionId };
}

describe("une partie en français, lue en anglais", () => {
  it("sert à chacun la question dans sa langue, les propositions au même rang", async () => {
    const { id } = await lancee();
    const pierre = (await lireEtatDePartie(id, "pierre", { langue: "fr" }))!.question!;
    const amy = (await lireEtatDePartie(id, "amy", { langue: "en" }))!.question!;
    assert.match(amy.question, /^English/);
    assert.doesNotMatch(pierre.question, /^English/);
    // Télé et téléphones montrent le même ordre : la même case des deux côtés.
    const paires = { Koweït: "Kuwait", Oman: "Oman!", Émirats: "Emirates", Qatar: "Qatar!" } as Record<string, string>;
    assert.deepEqual(amy.choices, pierre.choices!.map((c) => paires[c]));
  });

  it("corrige un choix fait en anglais, et l'écrit dans la langue de la partie", async () => {
    const { id, questionId } = await lancee();
    assert.equal(await repondreMulti(id, "amy", questionId, "Emirates", undefined, undefined, "en"), true);
    assert.equal(await repondreMulti(id, "pierre", questionId, "Koweït", undefined, undefined, "fr"), true);
    const lire = (u: string) =>
      db.select().from(partieReponse).where(and(eq(partieReponse.partieId, id), eq(partieReponse.username, u))).get();
    assert.deepEqual([(await lire("amy"))!.choice, (await lire("amy"))!.correct], ["Émirats", true]);
    assert.deepEqual([(await lire("pierre"))!.choice, (await lire("pierre"))!.correct], ["Koweït", false]);
    assert.equal(await repondreMulti(id, "amy", questionId, "n'importe quoi", undefined, undefined, "en"), false);

    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    const deAmy = (await lireEtatDePartie(id, "amy", { langue: "en", avecResultats: true }))!;
    const ligne = deAmy.recap!.find((l) => l.questionId === questionId)!;
    assert.equal(ligne.answer, "Emirates");
    assert.equal(ligne.question.explanation, "In English.");
    assert.deepEqual([ligne.reponses.amy!.choice, ligne.reponses.pierre!.choice], ["Emirates", "Kuwait"]);
    // Le barème, lui, ne dépend pas de qui lit.
    const dePierre = (await lireEtatDePartie(id, "pierre", { langue: "fr", avecResultats: true }))!;
    assert.deepEqual(deAmy.classement, dePierre.classement);
  });

  it("dit la trappe de la Battle Royale dans la langue de qui regarde", async () => {
    const { id, questionId } = await lancee("royale");
    await repondreMulti(id, "amy", questionId, "Kuwait", undefined, "souris", "en");
    await db.update(partie).set({ questionStartedAt: new Date(Date.now() - 120_000) }).where(eq(partie.id, id)).run();
    const lu = await lireResolution(id, "pierre", 0, "fr");
    const luEn = await lireResolution(id, "amy", 0, "en");
    if (lu.quoi !== "resolution" || luEn.quoi !== "resolution") return assert.fail(`${lu.quoi} / ${luEn.quoi}`);
    const sort = (r: typeof lu) => r.resolution.sorts.find((s) => s.username === "amy")!;
    assert.deepEqual([lu.resolution.solution, sort(lu).choix, sort(lu).trajet.at(-1)?.choix], ["Émirats", "Koweït", "Koweït"]);
    assert.deepEqual([luEn.resolution.solution, sort(luEn).choix, sort(luEn).trajet.at(-1)?.choix], ["Emirates", "Kuwait", "Kuwait"]);
    assert.equal(luEn.resolution.parChoix.Kuwait, 1);
    assert.ok(luEn.resolution.suite.quoi === "question" && /^English/.test(luEn.resolution.suite.question.question));
  });
});

describe("une traduction qui ne tombe pas juste", () => {
  const q = { choices: FR, answer: "Émirats" } as SessionQuestion;
  it("laisse la question dans la langue de la partie", () => {
    assert.equal(alignee(q, undefined), q);
    assert.equal(alignee(q, { choices: ["Emirates", "Kuwait"], answer: "Emirates" } as SessionQuestion), q);
    assert.equal(alignee(q, { choices: EN, answer: "Absente" } as SessionQuestion), q);
  });
  it("laisse tel quel un choix inconnu", () => {
    assert.equal(choixTraduit("Mars", q, { choices: EN, answer: "Emirates" } as SessionQuestion), "Mars");
  });
});
