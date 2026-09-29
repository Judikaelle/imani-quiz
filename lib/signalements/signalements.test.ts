import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { useTestDb } from "@/lib/test-support/db";
import { DEMO_QUESTIONS } from "@/lib/duel/demo-questions";
import { avecMotif, lienDeTicket, normaliserRaison, RAISON_MAX } from "./regles";

/**
 * Signaler une question : un geste pendant la partie, une raison à la fin, et
 * une liste que seule l'équipe lit.
 *
 * Le pool de démonstration suffit : ses questions existent sans base de
 * contenu, et c'est tout ce que le signalement vérifie d'elles.
 */
const MOI = "demo:Lea|aaa111";
const AUTRE = "demo:Noe|bbb222";
const Q1 = DEMO_QUESTIONS[0].id;
const Q2 = DEMO_QUESTIONS[1].id;

before(async () => {
  ({ cleanup } = await useTestDb());
});
let cleanup: () => void;
after(() => cleanup());

describe("la raison", () => {
  it("se garde sans blancs superflus, bornée, et vide ramenée à rien", () => {
    assert.equal(normaliserRaison("  la   réponse\nest fausse  "), "la réponse est fausse");
    assert.equal(normaliserRaison("   "), null);
    assert.equal(normaliserRaison(42), null);
    assert.equal(normaliserRaison("x".repeat(RAISON_MAX + 50))?.length, RAISON_MAX);
  });

  it("prend un motif en tête, sans le doubler", () => {
    assert.equal(avecMotif("", "Il y a une faute"), "Il y a une faute. ");
    assert.equal(avecMotif("« Marseile »", "Il y a une faute"), "Il y a une faute. « Marseile »");
    assert.equal(avecMotif("Il y a une faute. « Marseile »", "Il y a une faute"), "Il y a une faute. « Marseile »");
  });
});

describe("le ticket pré-rempli", () => {
  it("porte la question, la réponse et les raisons — pas les noms", () => {
    const url = new URL(
      lienDeTicket({ enonce: "Capitale de l'Australie ?", reponse: "Canberra", questionId: "q-1", raisons: ["C'est Sydney", null] }),
    );
    const corps = url.searchParams.get("body")!;
    assert.match(url.searchParams.get("title")!, /Capitale de l'Australie/);
    assert.match(corps, /Canberra/);
    assert.match(corps, /C'est Sydney/);
    assert.match(corps, /sans raison/);
  });
});

describe("un signalement", () => {
  it("se pose une fois par question et par partie, quel que soit le nombre de clics", async () => {
    const { signalerQuestion, mesSignalements } = await import("./queries");
    assert.equal(await signalerQuestion(MOI, Q1, "multi", "partie-1"), true);
    await signalerQuestion(MOI, Q1, "multi", "partie-1");
    assert.equal((await mesSignalements(MOI, "partie-1")).length, 1);
  });

  it("refuse une question qui n'existe pas, un mode inventé, une partie vide", async () => {
    const { signalerQuestion, mesSignalements } = await import("./queries");
    assert.equal(await signalerQuestion(MOI, "n-existe-pas", "multi", "partie-2"), false);
    assert.equal(await signalerQuestion(MOI, Q1, "tournoi", "partie-2"), false);
    assert.equal(await signalerQuestion(MOI, Q1, "multi", ""), false);
    assert.deepEqual(await mesSignalements(MOI, "partie-2"), []);
  });

  it("se retire, pendant la partie", async () => {
    const { signalerQuestion, retirerSignalement, mesSignalements } = await import("./queries");
    await signalerQuestion(MOI, Q1, "solo", "partie-3");
    await retirerSignalement(MOI, Q1, "partie-3");
    assert.deepEqual(await mesSignalements(MOI, "partie-3"), []);
  });

  it("reçoit sa raison en fin de partie, et seulement les siens", async () => {
    const { signalerQuestion, expliquerSignalements, mesSignalements } = await import("./queries");
    await signalerQuestion(MOI, Q1, "multi", "partie-4");
    await signalerQuestion(AUTRE, Q1, "multi", "partie-4");

    await expliquerSignalements(MOI, "partie-4", [
      { questionId: Q1, raison: "  La réponse est fausse. " },
      // Une raison sur une question jamais signalée ne signale rien.
      { questionId: Q2, raison: "et celle-ci" },
    ]);

    const miens = await mesSignalements(MOI, "partie-4");
    assert.deepEqual(
      miens.map((s) => [s.questionId, s.raison]),
      [[Q1, "La réponse est fausse."]],
    );
    assert.equal((await mesSignalements(AUTRE, "partie-4"))[0].raison, null, "la raison de l'une a été écrite chez l'autre");
  });
});

describe("la liste de l'équipe", () => {
  it("regroupe par question, et la range traitée quand on le dit — jusqu'au prochain signalement", async () => {
    const { signalerQuestion, listerQuestionsSignalees, marquerQuestionTraitee, compterQuestionsATraiter } = await import("./queries");
    await signalerQuestion(MOI, Q2, "royale", "partie-5");
    await signalerQuestion(AUTRE, Q2, "royale", "partie-5");

    const q2 = (await listerQuestionsSignalees({ traitees: false })).find((q) => q.questionId === Q2);
    assert.equal(q2?.signalements.length, 2);
    const avant = await compterQuestionsATraiter();

    await marquerQuestionTraitee(Q2, true);
    assert.equal(await compterQuestionsATraiter(), avant - 1);
    assert.ok((await listerQuestionsSignalees({ traitees: true })).some((q) => q.questionId === Q2));

    // Un nouveau signalement après correction la rouvre : la correction n'a pas suffi.
    await signalerQuestion(MOI, Q2, "solo", "partie-6");
    assert.ok((await listerQuestionsSignalees({ traitees: false })).some((q) => q.questionId === Q2));
  });
});
