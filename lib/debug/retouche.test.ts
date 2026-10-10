import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { questionRetouche, quizQuestion } from "@/lib/db/schema";
import type { DrizzleDb } from "@/lib/db/client";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import type { EtatQuestion, Saisie } from "./retouche-regles";
import { dernieresRetouches, leverSignalement, lireEtat, retoucherQuestion, verifierALaMain } from "./retouche";

let cleanup: () => void;
let db: DrizzleDb;
let contentDb: DrizzleDb;

const ID = "cg-geo-q0";
const LE_10 = new Date("2026-10-10T12:00:00Z");
const NOTE_DU_10 = "Vérifiée à la main par Pierre, le 10 octobre 2026, dans Debug › Corpus.";

before(async () => {
  ({ cleanup, db, contentDb } = await useTestDb());
  await seedThemes([{ slug: "cg-geo", name: "Géographie", questions: 1, mnemonic: "Ancienne astuce." }]);
});

after(() => cleanup());

beforeEach(async () => {
  await db.delete(questionRetouche).run();
});

/** La saisie qui reproduit l'état, avec une retouche par-dessus. */
function saisieDe(etat: EtatQuestion, retouche: Partial<Saisie> = {}): Saisie {
  const choix = etat.choices ?? [];
  return {
    question: etat.question,
    propositions: [...choix],
    bonne: choix.indexOf(etat.answer),
    notes: choix.map((c) => etat.choiceNotes?.[c] ?? ""),
    reponse: "",
    acceptees: [],
    explication: etat.explanation ?? "",
    astuce: etat.mnemonic ?? "",
    niveau: etat.difficulty ?? "",
    variantes: etat.variantes ?? [],
    ...retouche,
  };
}

async function etatActuel() {
  const lu = await lireEtat(ID);
  assert.ok(lu, "la question semée est introuvable");
  return lu;
}

describe("retoucher une question depuis le debug", () => {
  it("écrit la question dans la base de contenu, et la retouche dans celle du jeu", async () => {
    const { etat, version } = await etatActuel();
    await contentDb.update(quizQuestion).set({ factCheck: "unverified", factCheckNote: null }).where(eq(quizQuestion.id, ID)).run();
    const r = await retoucherQuestion("pierre", ID, version, saisieDe(etat, { astuce: "Nouvelle astuce.", niveau: "moyen" }), LE_10);
    assert.deepEqual(r, { ok: true, champs: ["mnemonic", "difficulty"] });

    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ID)).get();
    assert.equal(ligne?.mnemonic, "Nouvelle astuce.");
    assert.equal(ligne?.difficulty, "moyen");

    const journal = await db.select().from(questionRetouche).all();
    assert.equal(journal.length, 1);
    assert.equal(journal[0].username, "pierre");
    assert.deepEqual(journal[0].changements, {
      mnemonic: { avant: "Ancienne astuce.", apres: "Nouvelle astuce." },
      difficulty: { avant: null, apres: "moyen" },
      verifieeALaMain: { avant: null, apres: true },
      factCheck: { avant: "unverified", apres: "verified" },
      factCheckNote: { avant: null, apres: NOTE_DU_10 },
    });
  });

  it("marque vérifiée à la main la question qu'on retouche : qui l'a retouchée l'a lue", async () => {
    // Demandé le 10 octobre 2026 : une retouche enregistrée ne disait nulle
    // part qu'un humain avait regardé la question.
    await contentDb.update(quizQuestion).set({ factCheck: "unverified", factCheckNote: null }).where(eq(quizQuestion.id, ID)).run();
    const { etat, version } = await etatActuel();
    await retoucherQuestion("pierre", ID, version, saisieDe(etat, { astuce: "Une autre astuce." }), LE_10);
    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ID)).get();
    assert.equal(ligne?.factCheck, "verified");
    assert.equal(ligne?.factCheckNote, NOTE_DU_10);
  });

  it("refuse d'écraser une retouche faite entre-temps", async () => {
    // Deux personnes ouvrent la même question ; la première enregistre.
    const { etat, version } = await etatActuel();
    const premiere = await retoucherQuestion("tony", ID, version, saisieDe(etat, { astuce: "Celle de Tony." }));
    assert.equal(premiere.ok, true);

    const seconde = await retoucherQuestion("pierre", ID, version, saisieDe(etat, { astuce: "Celle de Pierre." }));
    assert.equal(seconde.ok, false);
    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ID)).get();
    assert.equal(ligne?.mnemonic, "Celle de Tony.");
    assert.equal((await db.select().from(questionRetouche).all()).length, 1);
  });

  it("n'écrit rien quand rien n'a changé", async () => {
    const { etat, version } = await etatActuel();
    const r = await retoucherQuestion("pierre", ID, version, saisieDe(etat));
    assert.deepEqual(r, { ok: true, champs: [] });
    assert.equal((await db.select().from(questionRetouche).all()).length, 0);
  });

  it("n'écrit rien d'une saisie refusée", async () => {
    const { etat, version } = await etatActuel();
    const r = await retoucherQuestion("pierre", ID, version, saisieDe(etat, { question: "  " }));
    assert.equal(r.ok, false);
    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ID)).get();
    assert.equal(ligne?.question, etat.question);
  });

  it("refuse une question qui n'existe pas", async () => {
    const { etat, version } = await etatActuel();
    const r = await retoucherQuestion("pierre", "inconnue", version, saisieDe(etat));
    assert.equal(r.ok, false);
  });

  it("sert le nouveau texte à la partie suivante, sans attendre le cache", async () => {
    // Une partie lit la question et la garde une minute en mémoire.
    await getQuestionsByIds([ID]);
    const { etat, version } = await etatActuel();
    await retoucherQuestion("pierre", ID, version, saisieDe(etat, { question: "Énoncé retouché ?" }));
    const relue = (await getQuestionsByIds([ID])).get(ID);
    assert.equal(relue?.question, "Énoncé retouché ?");
  });

  it("rend les dernières retouches de chaque question, la plus récente d'abord", async () => {
    const { etat, version } = await etatActuel();
    await retoucherQuestion("tony", ID, version, saisieDe(etat, { niveau: "facile" }));
    const suivante = await etatActuel();
    await retoucherQuestion("pierre", ID, suivante.version, saisieDe(suivante.etat, { astuce: "Encore mieux." }));

    const parQuestion = await dernieresRetouches([ID, "sans-retouche"]);
    assert.deepEqual(
      parQuestion.get(ID)?.map((r) => [r.username, r.quoi]),
      [
        ["pierre", ["astuce", "vérifiée à la main"]],
        ["tony", ["niveau", "vérifiée à la main"]],
      ],
    );
    assert.equal(parQuestion.has("sans-retouche"), false);
  });
});

describe("vérifier une question à la main, sans la retoucher", () => {
  it("la passe vérifiée, dit qui et quand en tête de sa note, et le consigne", async () => {
    const SOURCE = "Confirmée sur l'article.\nSource : https://fr.wikipedia.org/wiki/Géographie";
    await contentDb.update(quizQuestion).set({ factCheck: "unverified", factCheckNote: SOURCE }).where(eq(quizQuestion.id, ID)).run();
    assert.deepEqual(await verifierALaMain("tony", ID, LE_10), { ok: true });

    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, ID)).get();
    assert.equal(ligne?.factCheck, "verified");
    assert.equal(ligne?.factCheckNote, `Vérifiée à la main par Tony, le 10 octobre 2026, dans Debug › Corpus.\n\n${SOURCE}`);
    // Le reste de la question ne bouge pas.
    assert.equal(ligne?.mnemonic, (await etatActuel()).etat.mnemonic);

    const journal = await db.select().from(questionRetouche).all();
    assert.equal(journal.length, 1);
    assert.equal(journal[0].username, "tony");
    assert.deepEqual((await dernieresRetouches([ID])).get(ID)?.map((r) => r.quoi), [["vérifiée à la main"]]);
  });

  it("refuse une question qui n'existe pas", async () => {
    assert.equal((await verifierALaMain("pierre", "retiree-depuis", LE_10)).ok, false);
    assert.equal((await db.select().from(questionRetouche).all()).length, 0);
  });
});

describe("lever un signalement qui n'en était pas un", () => {
  const SIGNALEE = "cg-geo-q0";
  const NOTE = "À relire : les mots de la réponse « A » ne se retrouvent pas dans l'article « Géographie » (fr) cité en source.";

  it("rend la question à la file des « à vérifier », et le consigne", async () => {
    await contentDb.update(quizQuestion).set({ factCheck: "flagged", factCheckNote: NOTE }).where(eq(quizQuestion.id, SIGNALEE)).run();
    const r = await leverSignalement("tony", SIGNALEE);
    assert.deepEqual(r, { ok: true });

    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, SIGNALEE)).get();
    assert.equal(ligne?.factCheck, "unverified");
    assert.equal(ligne?.factCheckNote, null);

    const journal = await db.select().from(questionRetouche).all();
    assert.equal(journal.length, 1);
    assert.equal(journal[0].username, "tony");
    assert.deepEqual(journal[0].changements, {
      factCheck: { avant: "flagged", apres: "unverified" },
      factCheckNote: { avant: NOTE, apres: null },
    });
    // Et l'historique de la fiche le dit en mots d'écran.
    assert.deepEqual((await dernieresRetouches([SIGNALEE])).get(SIGNALEE)?.map((r) => r.quoi), [["signalement de Hyphe levé"]]);
  });

  it("ne touche pas une question qui n'est pas signalée", async () => {
    await contentDb.update(quizQuestion).set({ factCheck: "verified", factCheckNote: "Vérifiée.\nSource : https://fr.wikipedia.org/" }).where(eq(quizQuestion.id, SIGNALEE)).run();
    const r = await leverSignalement("pierre", SIGNALEE);
    assert.equal(r.ok, false);
    const ligne = await contentDb.select().from(quizQuestion).where(eq(quizQuestion.id, SIGNALEE)).get();
    assert.equal(ligne?.factCheck, "verified");
    assert.equal((await db.select().from(questionRetouche).all()).length, 0);
  });
});
