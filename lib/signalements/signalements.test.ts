import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, questionSignalement, soloSession } from "@/lib/db/schema";
import { DEMO_QUESTIONS } from "@/lib/duel/demo-questions";
import { creerPartie, rejoindrePartie } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { useTestDb } from "@/lib/test-support/db";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { fr } from "@/lib/i18n/fr";
import { avecMotif, lienDeTicket, MOTIFS, normaliserRaison, RAISON_MAX, RAISON_MIN, SIGNALEMENTS_PAR_JOUR } from "./regles";

/**
 * Signaler une question : un geste pendant la partie, une raison à la fin, et
 * une liste que seule l'équipe lit.
 *
 * Le pool de démonstration suffit : ses questions existent sans base de
 * contenu. Mais les parties, elles, sont vraies : un signalement ne se pose
 * que sur une question posée dans une partie de qui signale.
 */
const MOI = "demo:Lea|aaa111";
const AUTRE = "demo:Noe|bbb222";
const TIERS = "demo:Ana|ccc333";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

/** Une partie à deux, MOI hôte et AUTRE invitée, et ses questions. */
async function partieADeux(mode: "classique" | "royale" = "classique") {
  const { id, code } = await creerPartie(MOI, { count: 3, mode });
  await rejoindrePartie(code, AUTRE);
  const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
  return { id, q: p.questionIds, code };
}

/** Une séance d'entraînement, et ses questions. */
async function seanceDe(username: string) {
  const { id } = await creerSeance(username, { count: 5, theme: null });
  const s = (await db.select().from(soloSession).where(eq(soloSession.id, id)).get())!;
  return { id, q: s.questionIds };
}

describe("la raison", () => {
  it("se garde sans blancs superflus, bornée, et vide ramenée à rien", () => {
    assert.equal(normaliserRaison("  la   réponse\nest fausse  "), "la réponse est fausse");
    assert.equal(normaliserRaison("   "), null);
    // Une raison trop courte n'en est pas une (décision de Pierre, 11 décembre 2026).
    assert.equal(normaliserRaison("nul"), null);
    assert.equal(normaliserRaison("x".repeat(RAISON_MIN)), "x".repeat(RAISON_MIN));
    assert.equal(normaliserRaison(42), null);
    assert.equal(normaliserRaison("x".repeat(RAISON_MAX + 50))?.length, RAISON_MAX);
  });

  it("prend un motif en tête, sans le doubler", () => {
    assert.equal(avecMotif("", "Il y a une faute"), "Il y a une faute. ");
    assert.equal(avecMotif("« Marseile »", "Il y a une faute"), "Il y a une faute. « Marseile »");
    assert.equal(avecMotif("Il y a une faute. « Marseile »", "Il y a une faute"), "Il y a une faute. « Marseile »");
  });
});

describe("les motifs en un clic", () => {
  it("laissent signaler un contenu blessant, pas seulement une erreur", () => {
    // Ajouté le 27 novembre 2026 : on ne pouvait signaler qu'une erreur de
    // fond ou de forme, et une question qui blesse ou caricature n'avait pas
    // de mot pour le dire.
    assert.ok(MOTIFS.includes("blessant"), MOTIFS.join(" · "));
    assert.match(fr.signalement.motifs.blessant, /blessant/);
    assert.match(fr.signalement.motifs.blessant, /stéréotypé/);
  });

  it("ont une phrase dans chaque langue, et la raison reçoit la phrase affichée", () => {
    // Les motifs sont des codes : c'est l'écran qui les met en phrase, et la
    // phrase choisie entre dans la raison que le joueur lit puis envoie.
    for (const langue of ["fr", "en"] as const) {
      const t = dictionnaire(langue);
      for (const m of MOTIFS) assert.ok(t.signalement.motifs[m], `${langue} : ${m}`);
    }
    assert.notEqual(dictionnaire("en").signalement.motifs.fausse, fr.signalement.motifs.fausse);
    assert.equal(avecMotif("", dictionnaire("en").signalement.motifs.faute), "There is a typo. ");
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
    const { id, q } = await partieADeux();
    assert.equal(await signalerQuestion(MOI, q[0], "multi", id), true);
    await signalerQuestion(MOI, q[0], "multi", id);
    assert.equal((await mesSignalements(MOI, id)).length, 1);
  });

  it("refuse une question qui n'existe pas, un mode inventé, une partie vide", async () => {
    const { signalerQuestion, mesSignalements } = await import("./queries");
    const { id, q } = await partieADeux();
    assert.equal(await signalerQuestion(MOI, "n-existe-pas", "multi", id), false);
    assert.equal(await signalerQuestion(MOI, q[0], "tournoi", id), false);
    assert.equal(await signalerQuestion(MOI, q[0], "multi", ""), false);
    assert.deepEqual(await mesSignalements(MOI, id), []);
  });

  it("refuse une partie qu'on n'a pas jouée", async () => {
    // Un identifiant de partie au bon format suffisait : chaque identifiant
    // inventé faisait une ligne de plus, et deux mille signalements fabriqués
    // faisaient sortir les vrais de la liste de l'équipe.
    const { signalerQuestion } = await import("./queries");
    const { id, q } = await partieADeux();
    assert.equal(await signalerQuestion(TIERS, q[0], "multi", id), false);
    assert.equal(await signalerQuestion(TIERS, q[0], "multi", "partie-inventee"), false);
    const lignes = await db.select().from(questionSignalement).where(eq(questionSignalement.username, TIERS)).all();
    assert.deepEqual(lignes, []);
  });

  it("refuse une question qui n'a pas été posée dans la partie", async () => {
    const { signalerQuestion } = await import("./queries");
    const { id, q } = await partieADeux();
    const ailleurs = DEMO_QUESTIONS.find((d) => !q.includes(d.id))!.id;
    assert.equal(await signalerQuestion(MOI, ailleurs, "multi", id), false);
  });

  it("vaut pour chaque mode : la royale, l'entraînement", async () => {
    const { signalerQuestion } = await import("./queries");
    const royale = await partieADeux("royale");
    assert.equal(await signalerQuestion(AUTRE, royale.q[0], "royale", royale.id), true);
    const seance = await seanceDe(MOI);
    assert.equal(await signalerQuestion(MOI, seance.q[0], "solo", seance.id), true);
    assert.equal(await signalerQuestion(AUTRE, seance.q[0], "solo", seance.id), false, "la séance d'une autre");
  });

  it("a un plafond par jour", async () => {
    const { signalerQuestion } = await import("./queries");
    const { id, q } = await partieADeux();
    await db
      .insert(questionSignalement)
      .values(
        Array.from({ length: SIGNALEMENTS_PAR_JOUR }, (_, i) => ({ username: AUTRE, questionId: `q-${i}`, mode: "multi" as const, partieId: `p-${i}` })),
      )
      .run();
    assert.equal(await signalerQuestion(AUTRE, q[0], "multi", id), false);
    await db.delete(questionSignalement).where(eq(questionSignalement.username, AUTRE)).run();
  });

  it("se retire, pendant la partie", async () => {
    const { signalerQuestion, retirerSignalement, mesSignalements } = await import("./queries");
    const { id, q } = await seanceDe(MOI);
    await signalerQuestion(MOI, q[0], "solo", id);
    await retirerSignalement(MOI, q[0], id);
    assert.deepEqual(await mesSignalements(MOI, id), []);
  });

  it("reçoit sa raison en fin de partie, et seulement les siens", async () => {
    const { signalerQuestion, expliquerSignalements, mesSignalements } = await import("./queries");
    const { id, q } = await partieADeux();
    await signalerQuestion(MOI, q[0], "multi", id);
    await signalerQuestion(AUTRE, q[0], "multi", id);

    await expliquerSignalements(MOI, id, [
      { questionId: q[0], raison: "  La réponse est fausse. " },
      // Une raison sur une question jamais signalée ne signale rien.
      { questionId: q[1], raison: "et celle-ci" },
    ]);

    const miens = await mesSignalements(MOI, id);
    assert.deepEqual(
      miens.map((s) => [s.questionId, s.raison]),
      [[q[0], "La réponse est fausse."]],
    );
    assert.equal((await mesSignalements(AUTRE, id))[0].raison, null, "la raison de l'une a été écrite chez l'autre");
  });
});

describe("la liste de l'équipe", () => {
  it("regroupe par question, et la range traitée quand on le dit — jusqu'au prochain signalement", async () => {
    const { signalerQuestion, expliquerSignalements, listerQuestionsSignalees, marquerQuestionTraitee, compterQuestionsATraiter } = await import("./queries");
    const raison = (qui: string) => expliquerSignalements(qui, id, [{ questionId: visee, raison: "La réponse est fausse, c'est Ottawa." }]);
    // Une table vide d'abord : le pool de démonstration est petit, et la
    // question visée a pu être signalée par un test d'avant — le compte du
    // regroupement dépendait alors du tirage.
    await db.delete(questionSignalement).run();
    const { id, q, code } = await partieADeux("royale");
    const visee = q[1];
    await signalerQuestion(MOI, visee, "royale", id);
    await signalerQuestion(AUTRE, visee, "royale", id);
    // Sans raison, rien n'arrive à l'équipe.
    assert.ok(!(await listerQuestionsSignalees({ traitees: false })).some((x) => x.questionId === visee));
    assert.equal(await compterQuestionsATraiter(), 0);
    await raison(MOI);
    await raison(AUTRE);

    const signalee = (await listerQuestionsSignalees({ traitees: false })).find((x) => x.questionId === visee);
    assert.equal(signalee?.signalements.length, 2);
    const avant = await compterQuestionsATraiter();

    await marquerQuestionTraitee(visee, true);
    assert.equal(await compterQuestionsATraiter(), avant - 1);
    assert.ok((await listerQuestionsSignalees({ traitees: true })).some((x) => x.questionId === visee));

    // Un nouveau signalement après correction la rouvre : la correction n'a pas suffi.
    await rejoindrePartie(code, TIERS);
    assert.equal(await signalerQuestion(TIERS, visee, "royale", id), true);
    await raison(TIERS);
    assert.ok((await listerQuestionsSignalees({ traitees: false })).some((x) => x.questionId === visee));
  });
});

describe("le plafond par adresse", () => {
  // Audit du 1er décembre 2026 : le plafond était par identité, et une
  // identité de démonstration naît à chaque connexion — on noyait la liste de
  // l'équipe en se reconnectant (décision de Pierre le 2 décembre : plafonner
  // aussi par adresse).
  it("borne les signalements d'une adresse, quelle que soit l'identité", async () => {
    const { signalerQuestion } = await import("./queries");
    const { SIGNALEMENTS_PAR_ADRESSE } = await import("@/lib/securite/limites");
    const adresse = "203.0.113.77";
    let acceptes = 0;
    for (let k = 0; acceptes + 5 <= SIGNALEMENTS_PAR_ADRESSE.max + 5 && k < 40; k++) {
      const qui = `demo:Bruit${k}|${String(k).padStart(6, "0")}`;
      const { id, q } = await seanceDe(qui);
      for (const question of q) if (await signalerQuestion(qui, question, "solo", id, adresse)) acceptes++;
    }
    assert.equal(acceptes, SIGNALEMENTS_PAR_ADRESSE.max);
  });

  it("compte aussi les signalements retirés : signaler et retirer en boucle s'arrête", async () => {
    const { signalerQuestion, retirerSignalement } = await import("./queries");
    const { SIGNALEMENTS_PAR_ADRESSE } = await import("@/lib/securite/limites");
    const adresse = "203.0.113.78";
    const qui = "demo:Boucle|ddd444";
    const { id, q } = await seanceDe(qui);
    let acceptes = 0;
    for (let k = 0; k < SIGNALEMENTS_PAR_ADRESSE.max + 10; k++) {
      if (await signalerQuestion(qui, q[0], "solo", id, adresse)) acceptes++;
      await retirerSignalement(qui, q[0], id);
    }
    assert.equal(acceptes, SIGNALEMENTS_PAR_ADRESSE.max);
  });
});
