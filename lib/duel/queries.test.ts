import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { LONGUEUR_MAX_D_UNE_REPONSE } from "@/lib/quiz/choix";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { listDuelHistory } from "./history";
import { DUEL_BOT_USERNAME } from "./bot";
import { createDuelMatch } from "./match";
import { lectureDe } from "./lecture";
import { questionsEnCache, viderCacheQuestions } from "./cache-questions";
import { getQuestionsByIds } from "./question-pool";
import {
  DUEL_COUNTDOWN_SECONDS,
  DUEL_STAKE_GRACE_SECONDS,
  abandonDuel,
  createDuel,
  createDuelSurQuestions,
  etatPourLecteur,
  getDuelState,
  joinDuel,
  joinLatestDuel,
  readDuelState,
  refereeDuel,
  setDuelAvatar,
  setDuelConfidence,
  setDuelReady,
  skipDuelRevealBeats,
  startDuelReveal,
  voteDuelReveal,
  submitDuelAnswer,
} from "./queries";

const HOST = "pierre";
const GUEST = "tony";
/** Connecté, mais dans aucun de ces duels — les gardes de participation se mesurent contre lui. */
const INTRUS = "mallory";

let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    {
      slug: "cg-qcm",
      name: "QCM",
      questions: 20,
      explanation: "Parce que c'est ainsi.",
      mnemonic: "A comme Attention.",
      choiceNotes: { B: "B est le piège classique." },
    },
    { slug: "cg-libre", name: "Libre", questions: 20, mode: "libre", answer: "Marseille" },
  ]);
});

after(() => cleanup());

/** Un duel à deux joueurs, déjà lancé : les deux ont cliqué « prêt », la première question est ouverte. */
async function playingDuel(options: { mode?: "qcm" | "libre"; timerSeconds?: number } = {}) {
  const mode = options.mode ?? "qcm";
  const { id, code } = await createDuel(HOST, {
    count: 3,
    mode,
    theme: mode === "qcm" ? "cg-qcm" : "cg-libre",
    timerSeconds: options.timerSeconds ?? 30,
  });
  await joinDuel(code, GUEST);
  await setDuelReady(id, HOST);
  await setDuelReady(id, GUEST);
  const session = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
  return { id, session, questionId: session.questionIds[session.currentIndex] };
}

const answerOf = (duelId: string, username: string) =>
  db
    .select()
    .from(duelAnswer)
    .where(and(eq(duelAnswer.duelSessionId, duelId), eq(duelAnswer.username, username)))
    .get();

const statusOf = async (duelId: string) =>
  (await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get())!.status;

/** Recule le départ de la question pour simuler du temps écoulé sans attendre. */
/**
 * Ce qu'un antidatage perd en s'écrivant.
 *
 * Drizzle range les horodatages en secondes (`mode: "timestamp"`) : une date
 * posée à 4 000 ms d'ici est tronquée à la seconde inférieure, et se relit
 * donc jusqu'à 999 ms plus tôt. Le temps mesuré par le serveur en ressort
 * d'autant plus grand, toujours dans le même sens.
 *
 * Les bornes hautes de ces épreuves doivent laisser cette place. Faute de
 * quoi elles tiennent tant que la machine est rapide, et tombent le jour où
 * l'écriture prend un quart de seconde de plus — ce qui est arrivé en
 * intégration continue le 2026-09-11, sur « ~5000 ms, obtenu 6239 ».
 */
const TRONCATURE_MS = 1_000;

const backdate = (duelId: string, ms: number) =>
  db
    .update(duelSession)
    .set({ questionStartedAt: new Date(Date.now() - ms) })
    .where(eq(duelSession.id, duelId))
    .run();

describe("joinDuel — deux arrivées sur le même code", () => {
  it("n'inscrit qu'un invité quand deux le tapent au même moment", async () => {
    // Chacun lisait la place libre, puis l'écrivait : les deux recevaient le
    // salon, et le second effaçait le premier, qui ne recevait plus ensuite
    // que des refus.
    const { code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    const [a, b] = await Promise.all([joinDuel(code, GUEST), joinDuel(code, INTRUS)]);
    const admis = [a, b].filter((r) => "id" in r);
    assert.equal(admis.length, 1, "deux invités se sont crus admis");
    const id = (admis[0] as { id: string }).id;
    const inscrit = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.guestUsername;
    assert.equal(inscrit, "id" in a ? GUEST : INTRUS, "l'admis n'est pas celui qui est inscrit");
  });
});

describe("submitDuelAnswer — la notation est faite par le serveur", () => {
  it("marque fausse une mauvaise proposition, quoi qu'en dise l'appelant", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "B");
    assert.equal((await answerOf(id, HOST))?.correct, false);
  });

  it("reconnaît la bonne proposition", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "A");
    assert.equal((await answerOf(id, HOST))?.correct, true);
  });

  it("en texte libre, tolère une faute de frappe", async () => {
    const { id, questionId } = await playingDuel({ mode: "libre" });
    await submitDuelAnswer(id, HOST, questionId, "Marseile");
    assert.equal((await answerOf(id, HOST))?.correct, true);
  });

  it("en texte libre, refuse une autre réponse", async () => {
    const { id, questionId } = await playingDuel({ mode: "libre" });
    await submitDuelAnswer(id, HOST, questionId, "Toulouse");
    assert.equal((await answerOf(id, HOST))?.correct, false);
  });

  it("n'écrit pas un choix qu'aucune proposition ne porte, ni un texte libre démesuré", async () => {
    // Le choix de chacun revient à l'autre au projecteur : un texte inventé,
    // envoyé à la main, s'y affichait tel quel — et rien ne bornait sa longueur.
    const qcm = await playingDuel();
    await submitDuelAnswer(qcm.id, HOST, qcm.questionId, "Abonnez-vous à ma chaîne");
    assert.equal(await answerOf(qcm.id, HOST), undefined);

    const libre = await playingDuel({ mode: "libre" });
    await submitDuelAnswer(libre.id, HOST, libre.questionId, "x".repeat(LONGUEUR_MAX_D_UNE_REPONSE + 1));
    assert.equal(await answerOf(libre.id, HOST), undefined);
  });

  it("date la réponse sur l'horloge du serveur, pas sur celle du client", async () => {
    const { id, questionId } = await playingDuel({ timerSeconds: 30 });
    await backdate(id, 5_000);
    await submitDuelAnswer(id, HOST, questionId, "A");
    const ms = (await answerOf(id, HOST))!.answeredAtMs;
    assert.ok(ms >= 4_900 && ms <= 6_000, `attendu ~5000 ms, obtenu ${ms}`);
  });

  it("n'enregistre jamais un temps supérieur au chrono de la question", async () => {
    const { id, session, questionId } = await playingDuel({ timerSeconds: 30 });
    const limitMs = session.timerSeconds * 1000;
    // 2 s de marge : questionStartedAt est stocké à la seconde (voir
    // lib/db/schema.ts), donc reculer d'un poil sous l'échéance peut la
    // franchir une fois relu.
    await backdate(id, limitMs - 2_000);
    await submitDuelAnswer(id, HOST, questionId, "A");
    const ms = (await answerOf(id, HOST))!.answeredAtMs;
    assert.ok(ms <= limitMs, `attendu ≤ ${limitMs} ms, obtenu ${ms}`);
  });

  it("compte zéro pour une réponse donnée pendant le décompte de départ", async () => {
    // setDuelReady date le départ dans le futur : le temps écoulé est négatif
    // jusqu'au « 1 », et une réponse anticipée vaut zéro, pas un négatif.
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "A");
    assert.equal((await answerOf(id, HOST))?.answeredAtMs, 0);
  });

  it("refuse une réponse arrivée après le chrono ET sa grâce", async () => {
    const { id, questionId } = await playingDuel({ timerSeconds: 10 });
    await backdate(id, 120_000);
    await submitDuelAnswer(id, HOST, questionId, "A");
    assert.equal(await answerOf(id, HOST), undefined);
  });

  it("reçoit une réponse arrivée pendant la saignée, passé le chrono", async () => {
    // L'écran le promet — « Temps écoulé, mais la question reste ouverte » —
    // et laisse cliquer. Le serveur, lui, refermait la porte au chrono : la
    // proposition se perdait sans un mot, la certitude posée dessus ne
    // notait rien, et le joueur regardait « En attente… » jusqu'au bout des
    // quarante-cinq secondes de grâce, pour finir compté muet.
    const { id, questionId } = await playingDuel({ timerSeconds: 10 });
    await backdate(id, 20_000);
    await submitDuelAnswer(id, HOST, questionId, "A");
    const ligne = await answerOf(id, HOST);
    assert.ok(ligne, "la réponse donnée pendant la saignée s'est perdue");
    assert.equal(ligne.correct, true);
  });

  it("ignore une réponse portant sur une autre question que celle en cours", async () => {
    const { id, session } = await playingDuel();
    await submitDuelAnswer(id, HOST, session.questionIds[2], "A");
    assert.equal(await answerOf(id, HOST), undefined);
  });

  it("laisse changer d'avis tant que la certitude n'est pas posée", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "B");
    await submitDuelAnswer(id, HOST, questionId, "A");
    assert.equal((await answerOf(id, HOST))?.correct, true);
  });

  it("verrouille la réponse une fois la certitude déclarée", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "B");
    await setDuelConfidence(id, HOST, questionId, "high");
    await submitDuelAnswer(id, HOST, questionId, "A");
    assert.equal((await answerOf(id, HOST))?.correct, false);
  });

  it("refuse une certitude qui n'est pas l'un des cinq niveaux — le barème rendrait NaN", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "A");
    await setDuelConfidence(id, HOST, questionId, "absolument" as never);
    assert.equal((await answerOf(id, HOST))?.confidence, null);
  });
});

describe("createDuel — des réglages bornés", () => {
  it("ramène un chrono nul au plus court et un nombre de questions absurde au plus long", async () => {
    const { id } = await createDuel(HOST, { count: 10_000, timerSeconds: 0 });
    const session = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
    assert.equal(session.timerSeconds, 5);
    assert.ok(session.questionIds.length <= 30, `au plus 30 questions, obtenu ${session.questionIds.length}`);
  });
});

describe("le départ d'une question survit au stockage", () => {
  it("perd la fraction de seconde, vers le bas — ce qui justifie l'arrondi", async () => {
    // Drizzle stocke ces colonnes en secondes (`mode: "timestamp"`). Ce test
    // documente la contrainte dont dépend nextWholeSecond : si un jour la
    // colonne passait en millisecondes, il tomberait et l'arrondi pourrait
    // être retiré.
    const { id } = await playingDuel();
    const avecFraction = Math.floor(Date.now() / 1000) * 1000 + 750;
    await db
      .update(duelSession)
      .set({ questionStartedAt: new Date(avecFraction) })
      .where(eq(duelSession.id, id))
      .run();
    const relu = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.questionStartedAt!;
    assert.equal(relu.getTime(), avecFraction - 750);
  });

  it("ne fait jamais partir une question dans le passé", async () => {
    // Le vrai coût de la troncature : un départ antidaté referme la fenêtre
    // d'autant plus tôt, et la question durait jusqu'à une seconde de moins
    // que le chrono réglé.
    const { id, session } = await playingDuel({ timerSeconds: 30 });
    const premiere = session.questionIds[0];
    for (const joueur of [HOST, GUEST]) {
      await submitDuelAnswer(id, joueur, premiere, "A");
      await setDuelConfidence(id, joueur, premiere, "high");
    }

    const avant = Date.now();
    await getDuelState(id, HOST); // l'arbitre fait tourner la question
    const suivante = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;

    assert.equal(suivante.currentIndex, 1, "la question aurait dû tourner");
    const depart = suivante.questionStartedAt!.getTime();
    assert.equal(depart % 1000, 0, "une seconde entière, seule forme qui survive au stockage");
    assert.ok(depart >= avant, `départ antidaté de ${avant - depart} ms`);
    // Le temps de lecture : l'énoncé s'écrit avant que les propositions et le
    // chrono n'arrivent. Sans cette avance, le chrono partirait sur une
    // question qu'on n'a pas encore lue — c'était le cas avant le 31 août.
    //
    // Celui de CETTE question : la lecture suit la longueur de l'énoncé, donc
    // la comparer à une constante ne dirait plus rien.
    const enonce = (await getQuestionsByIds([suivante.questionIds[1]])).get(suivante.questionIds[1])!.question;
    const lecture = lectureDe(enonce);
    assert.ok(
      depart >= avant + lecture,
      `pas de temps de lecture : ${depart - avant} ms d'avance au lieu de ${lecture}`,
    );
  });

  it("laisse le décompte ET le temps de lecture avant la première question", async () => {
    const avant = Date.now();
    const { session } = await playingDuel();
    const depart = session.questionStartedAt!.getTime();
    // Une seconde de marge : la colonne est stockée à la seconde (voir
    // lib/db/schema.ts), et l'arrondi rabote toujours du même côté.
    const enonce = (await getQuestionsByIds([session.questionIds[0]])).get(session.questionIds[0])!.question;
    const attendue = DUEL_COUNTDOWN_SECONDS * 1000 + lectureDe(enonce) - 1000;
    assert.ok(depart >= avant + attendue, `avance de ${depart - avant} ms, attendue au moins ${attendue}`);
  });
});

describe("gardes de participation — un duel n'est pas ouvert à tous les connectés", () => {
  it("un tiers ne peut pas déposer de réponse", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, INTRUS, questionId, "A");
    assert.equal(await answerOf(id, INTRUS), undefined);
  });

  it("un tiers ne peut pas noter la certitude d'autrui", async () => {
    const { id, questionId } = await playingDuel();
    await submitDuelAnswer(id, HOST, questionId, "A");
    await setDuelConfidence(id, INTRUS, questionId, "certain");
    assert.equal((await answerOf(id, HOST))?.confidence, null);
  });

  it("un tiers ne peut pas abandonner le duel des autres", async () => {
    const { id } = await playingDuel();
    await abandonDuel(id, INTRUS);
    assert.equal(await statusOf(id), "playing");
  });

  it("un joueur du duel peut l'abandonner", async () => {
    const { id } = await playingDuel();
    await abandonDuel(id, HOST);
    assert.equal(await statusOf(id), "abandoned");
  });

  it("n'abandonne pas un duel déjà terminé", async () => {
    // Le projecteur et le récapitulatif se lisent sur un duel « finished » :
    // le faire passer à « abandoned » les rend inaccessibles, et aux DEUX
    // joueurs. Le bouton n'est pas à l'écran à ce moment-là — mais une action
    // serveur est une adresse comme une autre, et c'est le raisonnement que
    // ce fichier applique partout ailleurs.
    const { id } = await playingDuel();
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    await abandonDuel(id, HOST);
    assert.equal(await statusOf(id), "finished");
  });

  it("ne fait pas de l'hôte son propre invité", async () => {
    // Le code est sous ses yeux dans le salon, et « Rejoindre » l'acceptait :
    // il devenait son propre invité. Un seul compte des deux côtés, une seule
    // ligne de réponse par question, et un duel qui ne se joue plus. Le
    // raccourci sans code s'en gardait déjà ; celui-ci, non.
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    assert.deepEqual(await joinDuel(code, HOST), { id }, "l'hôte doit retomber sur sa propre salle");
    const session = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
    assert.equal(session.guestUsername, null, "l'hôte a été inscrit comme invité");
  });

  it("ne fait entrer personne dans un duel abandonné", async () => {
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await abandonDuel(id, HOST);
    // La place était libre, mais la salle est morte : y entrer n'offrait
    // qu'un écran « Ce duel a été abandonné ».
    assert.deepEqual(await joinDuel(code, GUEST), { error: "not_found" });
  });

  it("laisse revenir qui est déjà dans la partie, même commencée", async () => {
    // La garde de statut ne doit pas enfermer dehors celui qui retape son
    // code au milieu d'un duel.
    const { id, session } = await playingDuel();
    assert.deepEqual(await joinDuel(session.code, GUEST), { id });
    assert.deepEqual(await joinDuel(session.code, HOST), { id });
  });

  it("un tiers ne peut pas déclarer l'invité prêt", async () => {
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    await setDuelReady(id, INTRUS);
    const session = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
    assert.equal(session.guestReady, false);
    assert.equal(session.status, "waiting");
  });

  it("un tiers ne peut ni lancer, ni avancer, ni accélérer le reveal", async () => {
    const { id } = await playingDuel();
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();

    await startDuelReveal(id, INTRUS);
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealStartedAt, null);

    await startDuelReveal(id, HOST);
    await voteDuelReveal(id, INTRUS, "suite");
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealIndex, 0);

    // L'invité non plus : le rythme appartient à qui a créé la partie.
    await voteDuelReveal(id, GUEST, "suite");
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealIndex, 0);

    await voteDuelReveal(id, HOST, "suite");
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealIndex, 1);

    const before = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealStartedAt;
    await skipDuelRevealBeats(id, INTRUS, 10_000);
    const after = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.revealStartedAt;
    assert.deepEqual(after, before);
  });
});

describe("le temps annoncé par le navigateur", () => {
  it("est retenu tel quel quand il est plausible", () => {
    // Le navigateur date le clic à l'instant du clic ; le serveur, lui, ne
    // peut que dater la réception. Chronométrer à la réception faisait payer
    // sa latence à chaque joueur.
    return (async () => {
      const { id, questionId } = await playingDuel({ timerSeconds: 30 });
      await backdate(id, 6_000);
      await submitDuelAnswer(id, HOST, questionId, "A", 5_400);
      assert.equal((await answerOf(id, HOST))!.answeredAtMs, 5_400);
    })();
  });

  it("ne laisse pas annoncer un temps postérieur à la réception", () => {
    // Une requête ne voyage pas dans le temps : au-delà de ce que le serveur
    // a vu, c'est le serveur qui a raison.
    return (async () => {
      const { id, questionId } = await playingDuel({ timerSeconds: 30 });
      // La borne laisse la place à la troncature, et se calibre en plus sur
      // le temps réellement passé ici — antidatage compris, puisque cette
      // écriture-là compte aussi.
      const avant = Date.now();
      await backdate(id, 4_000);
      await submitDuelAnswer(id, HOST, questionId, "A", 25_000);
      const cout = Date.now() - avant;
      const ms = (await answerOf(id, HOST))!.answeredAtMs;
      const plafond = 4_000 + TRONCATURE_MS + cout + 200;
      assert.ok(ms <= plafond, `attendu ≤ ${plafond} ms, obtenu ${ms}`);
    })();
  });

  it("refuse un temps négatif", () => {
    return (async () => {
      const { id, questionId } = await playingDuel({ timerSeconds: 30 });
      await backdate(id, 4_000);
      await submitDuelAnswer(id, HOST, questionId, "A", -9_000);
      assert.equal((await answerOf(id, HOST))!.answeredAtMs, 0);
    })();
  });

  it("retombe sur l'horloge du serveur quand rien n'est annoncé", () => {
    return (async () => {
      const { id, questionId } = await playingDuel({ timerSeconds: 30 });
      // Borne haute calibrée, borne basse fixe : c'est elle qui porte le
      // sens — un serveur qui ignorerait son horloge enregistrerait zéro.
      const avant = Date.now();
      await backdate(id, 5_000);
      await submitDuelAnswer(id, HOST, questionId, "A");
      const cout = Date.now() - avant;
      const ms = (await answerOf(id, HOST))!.answeredAtMs;
      const plafond = 5_000 + TRONCATURE_MS + cout + 200;
      assert.ok(ms >= 4_900 && ms <= plafond, `attendu entre 4900 et ${plafond} ms, obtenu ${ms}`);
    })();
  });

  it("date aussi l'engagement sur l'horloge du navigateur", () => {
    return (async () => {
      const { id, questionId } = await playingDuel({ timerSeconds: 30 });
      await submitDuelAnswer(id, HOST, questionId, "A", 1_000);
      await backdate(id, 9_000);
      await setDuelConfidence(id, HOST, questionId, "high", 8_600);
      assert.equal((await answerOf(id, HOST))!.stakedAtMs, 8_600);
    })();
  });
});

describe("le chrono court jusqu'à la certitude", () => {
  it("date l'engagement sur l'horloge du serveur", async () => {
    const { id, questionId } = await playingDuel({ timerSeconds: 30 });
    await submitDuelAnswer(id, HOST, questionId, "A");
    await backdate(id, 8_000);
    await setDuelConfidence(id, HOST, questionId, "high");
    const ms = (await answerOf(id, HOST))!.stakedAtMs!;
    assert.ok(ms >= 7_900 && ms <= 9_000, `attendu ~8000 ms, obtenu ${ms}`);
  });

  it("laisse l'engagement dépasser le chrono — c'est ce qui se paie", async () => {
    const { id, questionId } = await playingDuel({ timerSeconds: 15 });
    await submitDuelAnswer(id, HOST, questionId, "A");
    await backdate(id, 21_000);
    await setDuelConfidence(id, HOST, questionId, "medium");
    const ms = (await answerOf(id, HOST))!.stakedAtMs!;
    assert.ok(ms > 15_000, `l'engagement aurait dû être daté au-delà du chrono, obtenu ${ms}`);
  });

  it("laisse au bot sa propre notation, sans l'engager de force", async () => {
    // L'arbitre estampille « chrono + grâce » toute ligne sans engagement :
    // c'est ce qui fait payer le silence. Le bot écrit sa certitude dans le
    // même geste que sa réponse, et s'y faisait prendre quand même — sa ligne
    // naît dans la passe qui ferme la question. Il payait donc quarante-cinq
    // points de saignée par question, perdait tout point de vitesse, et le
    // projecteur annonçait qu'il avait répondu en quatre-vingts secondes.
    const { id } = await createDuel(HOST, { count: 3, theme: "cg-qcm", againstBot: true });
    await setDuelReady(id, HOST);
    await backdate(id, 14_000);
    await getDuelState(id, HOST); // le bot joue, puis l'arbitre ferme

    const duBot = (await answerOf(id, DUEL_BOT_USERNAME))!;
    assert.ok(duBot, "le bot aurait dû répondre");
    assert.equal(duBot.stakedAtMs, duBot.answeredAtMs, "le bot a été engagé de force");
  });

  it("engage de force une réponse jamais notée, quand la grâce expire", async () => {
    // Sans ce trait, ne pas noter sa certitude serait gratuit : on éviterait
    // la saignée en renonçant à un bonus qui peut valoir zéro.
    const { id, session, questionId } = await playingDuel({ timerSeconds: 15 });
    await submitDuelAnswer(id, HOST, questionId, "A");
    await submitDuelAnswer(id, GUEST, questionId, "A");
    await backdate(id, 15_000 + DUEL_STAKE_GRACE_SECONDS * 1000 + 2_000);
    await getDuelState(id, HOST); // l'arbitre ferme la question

    const engage = (await answerOf(id, HOST))!.stakedAtMs;
    assert.equal(engage, 15_000 + DUEL_STAKE_GRACE_SECONDS * 1000);
    assert.notEqual(
      (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.currentIndex,
      session.currentIndex,
      "la question aurait dû tourner",
    );
  });

  it("refuse une certitude annoncée une fois le tour clos", async () => {
    // L'annonce vaut parce qu'elle précède le verdict. Une réponse que la
    // grâce a engagée de force reste `confidence` nulle : sans garde sur le
    // tour, un appel tardif venait la noter en connaissant déjà le résultat —
    // et réécrivait au passage `stakedAtMs`, effaçant toute la saignée.
    const { id, questionId } = await playingDuel({ timerSeconds: 15 });
    await submitDuelAnswer(id, HOST, questionId, "A");
    await submitDuelAnswer(id, GUEST, questionId, "A");
    await backdate(id, 15_000 + DUEL_STAKE_GRACE_SECONDS * 1000 + 2_000);
    await getDuelState(id, HOST); // l'arbitre ferme la question et engage de force

    await setDuelConfidence(id, HOST, questionId, "certain", 0);

    const apres = (await answerOf(id, HOST))!;
    assert.equal(apres.confidence, null, "un tour clos ne se note plus");
    assert.equal(apres.stakedAtMs, 15_000 + DUEL_STAKE_GRACE_SECONDS * 1000, "la saignée reste due");
  });

  it("refuse une certitude posée sur une question déjà passée", async () => {
    const { id, session } = await playingDuel({ timerSeconds: 30 });
    const premiere = session.questionIds[0];
    for (const joueur of [HOST, GUEST]) {
      await submitDuelAnswer(id, joueur, premiere, "A");
      await setDuelConfidence(id, joueur, premiere, "high");
    }
    await getDuelState(id, HOST); // la question tourne

    // La réponse de la première question est verrouillée, mais une réponse
    // sans certitude sur une question passée ne doit pas non plus s'ouvrir.
    const deuxieme = session.questionIds[1];
    await submitDuelAnswer(id, HOST, deuxieme, "A");
    await db.update(duelSession).set({ currentIndex: 2 }).where(eq(duelSession.id, id)).run();
    await setDuelConfidence(id, HOST, deuxieme, "certain");

    const ligne = await db
      .select()
      .from(duelAnswer)
      .where(
        and(eq(duelAnswer.duelSessionId, id), eq(duelAnswer.username, HOST), eq(duelAnswer.questionId, deuxieme)),
      )
      .get();
    assert.equal(ligne?.confidence, null, "seule la question à l'écran se note");
  });
});

describe("le rythme du projecteur", () => {
  it("est celui de qui le lance, et vaut pour les deux écrans", async () => {
    // Réglé par appareil, il divisait une horloge partagée : entre « Rapide »
    // et « Posé », l'un lisait deux fois plus loin dans la carte que l'autre,
    // et comme c'est l'hôte qui passe à la suivante — quand SON écran a fini —
    // l'autre perdait la fin de chaque carte.
    const { id } = await playingDuel();
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    await startDuelReveal(id, HOST, "pose");

    for (const qui of [HOST, GUEST]) {
      assert.equal((await getDuelState(id, qui))!.revealTempo, "pose", `${qui} ne suit pas le même rythme`);
    }
  });

  it("ne se laisse pas reposer une fois le projecteur parti", async () => {
    // Même garde que le départ, et pour la même raison : la cadence ne change
    // pas sous les yeux de celui qui regarde.
    const { id } = await playingDuel();
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    await startDuelReveal(id, HOST, "pose");
    await startDuelReveal(id, GUEST, "rapide");
    assert.equal((await getDuelState(id, HOST))!.revealTempo, "pose");
  });

  it("refuse un rythme inconnu plutôt que de le servir", async () => {
    // Servi tel quel, chaque écran le rejetterait de son côté et retomberait
    // sur son propre réglage — c'est-à-dire sur le défaut qu'on corrige.
    const { id } = await playingDuel();
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    await startDuelReveal(id, HOST, "turbo");
    assert.equal((await getDuelState(id, HOST))!.revealTempo, null);
  });
});

describe("qui a le droit de lire une salle", () => {
  it("ne fait rien faire au serveur pour un inconnu", async () => {
    // La route calculait l'état ENTIER puis rendait le 403 : un connecté
    // étranger au duel faisait charger les questions des autres et, avec
    // `?resultats=1`, rejouer leur barème — à chaque appel. L'arbitre avait
    // reçu sa garde ; la lecture, non.
    //
    // Le cache des questions sert de témoin : il ne se remplit que si
    // quelqu'un est allé les lire.
    const { id } = await playingDuel();

    viderCacheQuestions();
    const refus = await etatPourLecteur(id, INTRUS, { avecResultats: true });
    assert.equal(refus.quoi, "interdit");
    assert.equal(
      questionsEnCache((await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.questionIds).size,
      0,
      "les questions ont été chargées pour quelqu'un qui n'y a pas droit",
    );

    const permis = await etatPourLecteur(id, HOST);
    assert.equal(permis.quoi, "etat");
  });

  it("distingue une salle qui n'existe pas d'une salle qui n'est pas la sienne", async () => {
    assert.equal((await etatPourLecteur("duel-imaginaire", HOST)).quoi, "introuvable");
  });
});

describe("l'horloge servie à la salle", () => {
  it("donne une durée, jamais seulement une date", async () => {
    // L'écran comparait la date du serveur à son propre Date.now() : une
    // pendule fausse décalait la phase, la barre, le verrou des propositions
    // et le temps annoncé en retour. Le projecteur servait déjà une durée.
    const { id } = await playingDuel({ timerSeconds: 15 });
    await backdate(id, 4_000);
    const etat = (await getDuelState(id, HOST))!;

    assert.notEqual(etat.questionElapsedMs, null, "la salle n'a aucune durée à faire courir");
    // L'antidatage se tronque à la seconde en s'écrivant — voir TRONCATURE_MS.
    assert.ok(
      etat.questionElapsedMs! >= 4_000 && etat.questionElapsedMs! <= 4_000 + TRONCATURE_MS + 2_000,
      `durée hors de la fenêtre attendue : ${etat.questionElapsedMs}`,
    );
  });

  it("compte en négatif tant que la question n'a pas commencé", async () => {
    // Le départ est daté en avance : le décompte et la lecture vivent dans ce
    // temps négatif, et c'est lui qui tient les propositions fermées.
    const { id } = await playingDuel();
    const etat = (await getDuelState(id, HOST))!;
    assert.ok(etat.questionElapsedMs! < 0, `la première question devrait être à venir : ${etat.questionElapsedMs}`);
  });
});

describe("ce que le projecteur additionne", () => {
  /**
   * Un duel terminé où l'hôte a tardé à s'engager sur la question du milieu.
   *
   * C'est le cas qui séparait les deux comptes : la saignée retranche du
   * score courant, et elle n'apparaît pas dans les points de la question.
   */
  async function duelAvecSaignee() {
    const { id, session } = await playingDuel({ timerSeconds: 15 });
    for (const [rang, questionId] of session.questionIds.entries()) {
      for (const username of [HOST, GUEST]) {
        const tard = username === HOST && rang === 1;
        await db
          .insert(duelAnswer)
          .values({
            duelSessionId: id,
            username,
            questionId,
            choice: "A",
            correct: true,
            answeredAtMs: 2_000,
            stakedAtMs: tard ? 45_000 : 2_500,
            confidence: "medium",
          })
          .run();
      }
    }
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    return id;
  }

  it("additionne exactement ce que le barème compte", async () => {
    // Le tableau du projecteur, la courbe et la liste du récapitulatif
    // cumulaient les points BRUTS d'une question — sans la saignée, qui se
    // prélève sur le score et non sur la question. Un duel de cinq questions
    // s'affichait 62 à 44 au projecteur et 41 à 44 au récapitulatif, l'écran
    // suivant : le dernier sticker couronnait qui avait perdu.
    const id = await duelAvecSaignee();
    const etat = (await getDuelState(id, HOST, { avecResultats: true }))!;
    const lignes = etat.results!;

    assert.ok(
      lignes.some((l) => (l.hostBreakdown?.saignee ?? 0) > 0),
      "aucune saignée : l'épreuve ne prouverait rien",
    );
    const somme = lignes.reduce((n, l) => n + l.hostPoints, 0);
    assert.equal(somme, etat.summary!.host.points, "la somme des questions n'est pas le score");
    assert.equal(lignes.at(-1)!.hostTotal, etat.summary!.host.points, "le dernier cumul n'est pas le score");
  });
});

describe("le projecteur suit le rythme de l'hôte, et coupe court à deux", () => {
  /** Un duel terminé, projecteur lancé, prêt à être avancé. */
  async function projecteurLance(contreLeBot = false) {
    const { id } = await playingDuel();
    if (contreLeBot) {
      await db.update(duelSession).set({ guestUsername: DUEL_BOT_USERNAME }).where(eq(duelSession.id, id)).run();
    }
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();
    await startDuelReveal(id, HOST);
    return id;
  }
  const relire = async (id: string) =>
    (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;

  it("avance sur la seule demande de l'hôte", async () => {
    const id = await projecteurLance();
    await voteDuelReveal(id, HOST, "suite");
    assert.equal((await relire(id)).revealIndex, 1, "l'hôte n'a personne à attendre");
  });

  it("n'écrit qu'un vote que le projecteur connaît", async () => {
    // L'énumération de drizzle n'est pas vérifiée par SQLite : tout autre texte
    // s'écrivait, et repartait chez l'adversaire à chaque relevé d'une seconde.
    const id = await projecteurLance();
    await voteDuelReveal(id, GUEST, "Abonnez-vous à ma chaîne" as never);
    assert.equal((await relire(id)).guestRevealVote, null);
  });

  it("oublie les votes une fois la carte passée, pour ne pas enchaîner sur un vote périmé", async () => {
    const id = await projecteurLance();
    // L'invité a demandé le récapitulatif ; l'hôte passe à la suite. Sa
    // demande ne doit pas survivre à la carte, sans quoi elle s'appliquerait
    // à la suivante sans qu'il ait rien fait.
    await voteDuelReveal(id, GUEST, "recap");
    await voteDuelReveal(id, HOST, "suite");
    const apres = await relire(id);
    assert.equal(apres.revealIndex, 1);
    assert.equal(apres.hostRevealVote, null);
    assert.equal(apres.guestRevealVote, null);
  });

  it("file au récapitulatif quand les deux le demandent", async () => {
    const id = await projecteurLance();
    const total = (await relire(id)).questionIds.length;
    await voteDuelReveal(id, HOST, "recap");
    await voteDuelReveal(id, GUEST, "recap");
    assert.equal((await relire(id)).revealIndex, total, "le projecteur aurait dû sauter à la fin");
  });

  it("ne coupe pas court sur la demande d'un seul", async () => {
    // Filer au récapitulatif escamote ce que l'autre n'a peut-être pas fini
    // de lire, et ne se rattrape pas : les deux doivent le vouloir.
    const id = await projecteurLance();
    await voteDuelReveal(id, HOST, "recap");
    assert.equal((await relire(id)).revealIndex, 0);
  });

  it("n'attend pas le bot, qui n'a pas d'avis", async () => {
    const id = await projecteurLance(true);
    await voteDuelReveal(id, HOST, "suite");
    assert.equal((await relire(id)).revealIndex, 1, "contre le bot, rien ne doit attendre");
  });

  it("ne dépasse jamais la dernière carte", async () => {
    const id = await projecteurLance();
    const total = (await relire(id)).questionIds.length;
    for (let i = 0; i < total + 3; i++) await voteDuelReveal(id, HOST, "suite");
    assert.equal((await relire(id)).revealIndex, total);
  });

  it("ne place jamais le départ du projecteur dans le futur", async () => {
    // `revealStartedAt` est partagé : c'est de lui que les deux écrans
    // dérivent tous leurs temps. Un saut négatif le poussait en avant, et
    // figeait le projecteur chez l'autre autant de temps qu'on voulait.
    const id = await projecteurLance();
    const avant = Date.now();
    await skipDuelRevealBeats(id, GUEST, -600_000);
    const depart = (await relire(id)).revealStartedAt!.getTime();
    assert.ok(depart <= avant + 1000, `départ posté ${depart - avant} ms dans le futur`);
  });

  it("ne saute les temps que sur un projecteur, pas sur une partie en cours", async () => {
    const { id } = await playingDuel();
    const avant = (await relire(id)).revealStartedAt;
    await skipDuelRevealBeats(id, HOST, 30_000);
    assert.equal((await relire(id)).revealStartedAt, avant, "rien à sauter tant qu'on joue");
  });
});

describe("un code de Playoffs et un code de duel ne sont pas interchangeables", () => {
  /** La manche 1 d'un Playoffs tout neuf, encore sans invité. */
  async function premiereManche() {
    // Thème imposé : un tirage aléatoire pouvait tomber sur cg-libre, qui n'a
    // aucune question en QCM, et faire échouer la création.
    const { id } = await createDuelMatch(HOST, {
      maxRounds: 3,
      roundQuestions: 3,
      themeMode: "manual",
      themes: ["cg-qcm", "cg-qcm", "cg-qcm"],
    });
    return (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
  }

  it("refuse d'ouvrir un duel avec le code d'une manche de Playoffs", async () => {
    // Une manche de Playoffs est une duel_session comme une autre et porte
    // donc son propre code. Le taper ici sortait le joueur de son match pour
    // l'amener sur la manche, détachée du reste.
    const manche = await premiereManche();
    assert.deepEqual(await joinDuel(manche.code, GUEST), { error: "not_found" });
  });

  it("ne propose pas une manche de Playoffs comme « dernier duel en attente »", async () => {
    const manche = await premiereManche();
    const rejoint = await joinLatestDuel(GUEST);
    if (!("error" in rejoint)) {
      assert.notEqual(rejoint.id, manche.id, "le raccourci sans code a happé une manche de Playoffs");
    }
  });
});

describe("l'historique des duels ne compte que des duels", () => {
  it("laisse les manches de Playoffs à l'historique des matchs", async () => {
    // Une manche est une duel_session terminée comme une autre : un BO3
    // ajoutait trois lignes à l'historique des duels, faussait le bilan
    // V/D/N, et chaque ligne menait vers la manche détachée de son match.
    const duel = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, duel.id)).run();

    const { id: matchId } = await createDuelMatch(HOST, {
      maxRounds: 3,
      roundQuestions: 3,
      themeMode: "manual",
      themes: ["cg-qcm", "cg-qcm", "cg-qcm"],
    });
    const manche = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, matchId), eq(duelSession.matchRound, 1)))
      .get())!;
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, manche.id)).run();

    const historique = await listDuelHistory(HOST);
    assert.ok(
      historique.some((h) => h.id === duel.id),
      "le duel autonome doit y figurer",
    );
    assert.equal(
      historique.some((h) => h.id === manche.id),
      false,
      "la manche de Playoffs ne doit pas y figurer",
    );
  });

  it("nomme l'adversaire, plutôt que d'afficher son identité technique", async () => {
    // Un compte de démo s'appelle « demo:Tony|bbb222 » en base, et c'est tel
    // quel que l'historique l'affichait.
    const hote = "demo:Lea|aaa111";
    const invite = "demo:Tony|bbb222";
    const { id, code } = await createDuel(hote, { count: 3 });
    await joinDuel(code, invite);
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();

    const ligne = (await listDuelHistory(hote)).find((h) => h.id === id)!;
    assert.equal(ligne.opponent, "Tony");
  });
});

describe("setDuelAvatar — la figure choisie dans le salon", () => {
  /** Un duel en attente, hôte et invité en place. */
  async function salon() {
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    return id;
  }
  const relire = async (id: string) => (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;

  it("écrit la figure de l'hôte sans toucher à celle de l'invité", async () => {
    const id = await salon();
    await setDuelAvatar(id, HOST, "renard");
    const s = await relire(id);
    assert.equal(s.hostAvatar, "renard");
    assert.equal(s.guestAvatar, null);
  });

  it("écrit la figure de l'invité de son côté", async () => {
    const id = await salon();
    await setDuelAvatar(id, GUEST, "panda");
    const s = await relire(id);
    assert.equal(s.guestAvatar, "panda");
    assert.equal(s.hostAvatar, null);
  });

  it("refuse un identifiant hors de la liste", async () => {
    // La valeur vient d'un appel que n'importe qui peut fabriquer, et rien
    // d'autre que ces dix figures n'a de rendu prévu à l'écran.
    const id = await salon();
    await setDuelAvatar(id, HOST, "dragon-a-trois-tetes");
    assert.equal((await relire(id)).hostAvatar, null);
  });

  it("refuse un joueur étranger au duel", async () => {
    const id = await salon();
    await setDuelAvatar(id, INTRUS, "lion");
    const s = await relire(id);
    assert.equal(s.hostAvatar, null);
    assert.equal(s.guestAvatar, null);
  });

  it("n'accepte plus de changement une fois la partie lancée", async () => {
    // Changer d'apparence en cours de route brouillerait la lecture du
    // projecteur, qui identifie les joueurs par leur couleur et leur figure.
    const id = await salon();
    await setDuelAvatar(id, HOST, "renard");
    await setDuelReady(id, HOST);
    await setDuelReady(id, GUEST);
    await setDuelAvatar(id, HOST, "koala");
    assert.equal((await relire(id)).hostAvatar, "renard");
  });

  it("donne au bot sa figure dès la création", async () => {
    // Il ne passe jamais par le salon : sans ça, il s'affichait avec le
    // masque de repli, ce qui ressemble à un défaut plutôt qu'à un choix.
    const { id } = await createDuel(HOST, { count: 3, theme: "cg-qcm", againstBot: true });
    assert.equal((await relire(id)).guestAvatar, "manchot");
  });

  it("expose les deux figures dans l'état lu par la salle", async () => {
    const id = await salon();
    await setDuelAvatar(id, HOST, "hibou");
    await setDuelAvatar(id, GUEST, "poulpe");
    const state = (await getDuelState(id, HOST))!;
    assert.equal(state.hostAvatar, "hibou");
    assert.equal(state.guestAvatar, "poulpe");
  });
});

describe("la solution ne quitte pas le serveur pendant la partie", () => {
  it("retire réponse, formulations acceptées et explication de l'état", async () => {
    // L'état envoyait la question entière : ouvrir les outils de
    // développement suffisait à lire la bonne réponse avant de répondre. Un
    // client empaqueté pour Steam étant entièrement inspectable, le problème
    // est structurel et pas théorique.
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    await setDuelReady(id, HOST);
    await setDuelReady(id, GUEST);

    const state = (await getDuelState(id, HOST))!;
    const question = state.question as unknown as Record<string, unknown>;
    assert.ok(question, "une question devrait être en cours");
    assert.ok(question.question, "l'énoncé doit bien être là");
    assert.deepEqual(question.choices, ["A", "B", "C", "D"], "les propositions aussi");

    // Le moyen mnémotechnique et les notes par proposition résolvent la
    // question aussi sûrement que la réponse : une astuce pour retenir « Le
    // lac Tchad » le nomme, et une note qui dit pourquoi une proposition est
    // fausse désigne les autres.
    for (const champ of ["answer", "acceptedAnswers", "explanation", "mnemonic", "choiceNotes"]) {
      assert.equal(champ in question, false, `« ${champ} » n'a rien à faire dans l'état en cours de partie`);
    }
    // Et rien d'autre ne doit non plus contenir la réponse en clair.
    assert.equal(JSON.stringify(state).includes('"answer"'), false, "la réponse figure ailleurs dans l'état");
  });

  it("rend la solution quand la salle réclame les résultats", async () => {
    // Au reveal, l'information ne décide plus de rien : elle doit revenir,
    // sans quoi l'écran de résultats n'a plus rien à montrer.
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();

    const state = (await getDuelState(id, HOST, { avecResultats: true }))!;
    assert.ok(state.results && state.results.length > 0, "les résultats devraient être là");
    assert.equal(state.results[0].question.answer, "A", "la bonne réponse revient avec les résultats");
  });

  it("ne renvoie pas les résultats au sondage ordinaire", async () => {
    // Ils ne changent plus — la partie est finie — et pèsent 91 % de l'état.
    // Les renvoyer chaque seconde et par joueur, pendant tout le projecteur,
    // faisait près de deux mégaoctets d'octets identiques par partie.
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, id)).run();

    const leger = (await getDuelState(id, HOST))!;
    assert.equal(leger.results, null);
    assert.equal(leger.summary, null);
    // Ce dont la salle a besoin à chaque seconde, en revanche, est toujours là.
    assert.equal(leger.status, "finished");
    assert.equal(leger.totalQuestions, 3);
  });
});

describe("l'arbitre est sorti de la lecture", () => {
  /** Un duel dont la question en cours est réglée : les deux ont répondu et misé. */
  async function questionReglee() {
    const { id, code } = await createDuel(HOST, { count: 3, theme: "cg-qcm" });
    await joinDuel(code, GUEST);
    await setDuelReady(id, HOST);
    await setDuelReady(id, GUEST);
    const s = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
    const premiere = s.questionIds[0];
    for (const joueur of [HOST, GUEST]) {
      await submitDuelAnswer(id, joueur, premiere, "A");
      await setDuelConfidence(id, joueur, premiere, "high");
    }
    return id;
  }
  const indice = async (id: string) =>
    (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!.currentIndex;

  it("lire cent fois ne fait pas tourner la question", async () => {
    // C'est toute la raison du découpage : LIRE l'état faisait avancer le
    // jeu, donc l'arbitrage se trouvait multiplié par le nombre de lecteurs.
    // À deux joueurs cela passait ; à cinquante, cinquante arbitres se
    // marchent dessus chaque seconde.
    const id = await questionReglee();
    assert.equal(await indice(id), 0);

    for (let i = 0; i < 100; i++) await readDuelState(id, HOST);
    assert.equal(await indice(id), 0, "la lecture a fait avancer le duel");
  });

  it("l'arbitre, lui, la fait tourner", async () => {
    const id = await questionReglee();
    await refereeDuel(id);
    assert.equal(await indice(id), 1, "l'arbitre devrait avoir fait tourner la question");
  });

  it("arbitrer deux fois ne saute pas une question", async () => {
    // La garde sur currentIndex reste ce qui rend deux arbitres concurrents
    // inoffensifs : le second ne touche rien.
    const id = await questionReglee();
    await Promise.all([refereeDuel(id), refereeDuel(id)]);
    assert.equal(await indice(id), 1, "deux arbitres simultanés ont sauté une question");
  });

  it("getDuelState compose toujours les deux", async () => {
    const id = await questionReglee();
    const state = (await getDuelState(id, HOST))!;
    assert.equal(state.currentIndex, 1, "la fonction historique doit arbitrer puis lire");
  });
});

describe("jouer une question précise", () => {
  it("monte un duel sur les questions demandées, bot en place", async () => {
    // Le mode debug s'en sert pour voir une question rendue en jeu : c'est le
    // seul chemin possible, le tirage ordinaire ne se commande pas.
    const { id } = await createDuelSurQuestions(HOST, ["cg-qcm-q3", "cg-qcm-q7"]);
    const [session] = await db.select().from(duelSession).where(eq(duelSession.id, id)).all();
    assert.deepEqual(session.questionIds, ["cg-qcm-q3", "cg-qcm-q7"], "l'ordre demandé est respecté");
    assert.equal(session.guestReady, true, "le bot n'a personne à attendre");
    assert.equal(session.theme, null);
  });

  it("refuse une liste vide", async () => {
    // Un duel sans question s'ouvrirait sur un écran mort, et l'erreur se
    // lirait bien plus loin.
    await assert.rejects(() => createDuelSurQuestions(HOST, []), /Aucune question/);
  });
});
