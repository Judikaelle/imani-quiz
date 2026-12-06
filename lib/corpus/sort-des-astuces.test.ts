import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { document, questionRetouche, questionTraduction, quizQuestion } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { lotDAstuces } from "./astuces";

/**
 * Trancher n'écrit que la décision ; appliquer écrit la question et la
 * consigne. Une relecture faite à deux en production ne doit rien montrer
 * aux joueurs avant que Pierre lance l'application.
 */
const PIERRE = "pierre";
const ENTREE = lotDAstuces(4)!.entrees.find((e) => e.astuce.trim())!;
let db: DrizzleDb;
let contentDb: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, contentDb, cleanup } = await useTestDb());
  await contentDb.insert(document).values({ id: "doc", title: "Doc", slug: "doc", contentJson: {} }).run();
  await contentDb
    .insert(quizQuestion)
    .values({
      id: ENTREE.id,
      documentId: "doc",
      mode: "qcm",
      question: "Q ?",
      choices: ["A", "B", "C", "D"],
      answer: "A",
      explanation: "Ancien corps.\n\nSource : https://exemple.org",
      mnemonic: null,
    })
    .run();
  await contentDb
    .insert(questionTraduction)
    .values({ questionId: ENTREE.id, langue: "en", statut: "traduite", question: "Q?", choices: ["A", "B", "C", "D"], answer: "A", explanation: "Old body.\n\nSource: https://example.org", mnemonic: "The old hint.", lot: "lot-001" })
    .run();
});
after(() => cleanup());

const question = () => contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ENTREE.id)).get();

describe("le sort des astuces d'un lot", () => {
  it("garde la correction d'une relecture sans toucher à la question", async () => {
    const { lireSorts, trancher } = await import("./sort-des-astuces");
    const r = await trancher(PIERRE, 4, ENTREE.id, "corrigee", { astuce: "  Reprise.  ", information: "" });
    assert.deepEqual(r, { ok: true });
    const sort = (await lireSorts(4)).get(ENTREE.id)!;
    assert.equal(sort.decision, "corrigee");
    assert.equal(sort.astuce, "Reprise.");
    assert.equal(sort.information, null);
    assert.equal((await question())!.mnemonic, null, "trancher a écrit dans la base que les joueurs lisent");
  });

  it("refuse une question qui n'est pas dans le lot", async () => {
    const { trancher } = await import("./sort-des-astuces");
    const r = await trancher(PIERRE, 3, ENTREE.id, "gardee");
    assert.equal(r.ok, false);
  });

  it("refuse une correction hors des limites", async () => {
    const { trancher } = await import("./sort-des-astuces");
    const r = await trancher(PIERRE, 4, ENTREE.id, "corrigee", { astuce: "x".repeat(101), information: "" });
    assert.equal(r.ok, false);
  });

  it("applique, consigne avant et après avec le lot, et ne se retranche plus", async () => {
    const { appliquer, lireSorts, trancher } = await import("./sort-des-astuces");
    const avant = { mnemonic: null, explanation: "Ancien corps.\n\nSource : https://exemple.org" };
    await appliquer(PIERRE, 4, ENTREE.id, avant, { mnemonic: "Reprise." });

    assert.equal((await question())!.mnemonic, "Reprise.");
    const trace = await db.select().from(questionRetouche).where(eq(questionRetouche.questionId, ENTREE.id)).get();
    assert.deepEqual(trace!.changements, {
      mnemonic: { avant: null, apres: "Reprise." },
      lotDAstuces: { avant: null, apres: 4 },
    });
    const sort = (await lireSorts(4)).get(ENTREE.id)!;
    assert.ok(sort.appliqueeLe, "l'application n'est pas datée : le script la referait");
    assert.equal(sort.decision, "corrigee", "appliquer a effacé la décision");

    const r = await trancher(PIERRE, 4, ENTREE.id, "ecartee");
    assert.equal(r.ok, false);
  });

  it("écrit l'anglais avec le français, et le consigne", async () => {
    // Sans lui, la partie en anglais gardait l'astuce que la relecture venait de remplacer.
    const { appliquer } = await import("./sort-des-astuces");
    const avant = { mnemonic: "Reprise.", explanation: "Ancien corps.\n\nSource : https://exemple.org" };
    const avantEn = { mnemonic: "The old hint.", explanation: "Old body.\n\nSource: https://example.org" };
    await appliquer(PIERRE, 4, ENTREE.id, avant, { mnemonic: "Reprise deux." }, { avant: avantEn, ecrire: { mnemonic: "Second take." } });

    const en = await contentDb.select().from(questionTraduction).where(eq(questionTraduction.questionId, ENTREE.id)).get();
    assert.equal(en!.mnemonic, "Second take.");
    assert.equal(en!.explanation, avantEn.explanation);
    const traces = await db.select().from(questionRetouche).where(eq(questionRetouche.questionId, ENTREE.id)).all();
    assert.deepEqual(traces.at(-1)!.changements.mnemonicEn, { avant: "The old hint.", apres: "Second take." });
  });
});
