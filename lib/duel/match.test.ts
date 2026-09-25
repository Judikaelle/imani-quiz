import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelMatch, duelSession } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { ALL_THEMES, RANDOM_THEME } from "./match-format";
import { questionsEnCache, viderCacheQuestions } from "./cache-questions";
import {
  abandonDuelMatch,
  etatDuMatchPourLecteur,
  createDuelMatch,
  getDuelMatchState,
  joinDuelMatch,
  joinLatestDuelMatch,
  readDuelMatchState,
  refereeDuelMatch,
} from "./match";

const HOST = "pierre";
const GUEST = "tony";
const INTRUS = "mallory";

/** La ligne du match, relue. Écrite quatre fois à la main avant d'être nommée. */
async function matchRow(id: string) {
  return (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!;
}

let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    { slug: "cg-histoire", name: "Histoire", questions: 20 },
    { slug: "cg-geographie", name: "Géographie", questions: 20 },
    { slug: "cg-sciences", name: "Sciences", questions: 20 },
  ]);
});

after(() => cleanup());

/** Un match à deux joueurs, la manche 1 créée et l'invité en place. */
async function startedMatch(maxRounds = 3, options: Partial<Parameters<typeof createDuelMatch>[1]> = {}) {
  const { id, code } = await createDuelMatch(HOST, { maxRounds, roundQuestions: 3, ...options });
  await joinDuelMatch(code, GUEST);
  return id;
}

/**
 * Termine une manche sur le résultat voulu, sans la jouer.
 *
 * Le gagnant répond juste à tout, le perdant ne répond pas : scoreDuel donne
 * alors des points à l'un et zéro à l'autre. Une égalité, c'est personne qui
 * répond — zéro partout.
 */
async function finishRound(matchId: string, round: number, winner: "host" | "guest" | "draw") {
  const session = (await db
    .select()
    .from(duelSession)
    .where(and(eq(duelSession.matchId, matchId), eq(duelSession.matchRound, round)))
    .get())!;
  assert.ok(session, `la manche ${round} devrait exister`);
  if (winner !== "draw") {
    const username = winner === "host" ? HOST : GUEST;
    for (const questionId of session.questionIds) {
      await db
        .insert(duelAnswer)
        .values({ duelSessionId: session.id, username, questionId, correct: true, choice: "A", answeredAtMs: 500 })
        .run();
    }
  }
  await db.update(duelSession).set({ status: "finished" }).where(eq(duelSession.id, session.id)).run();
}

describe("qui a le droit de lire un match", () => {
  it("ne fait rien faire au serveur pour un inconnu", async () => {
    // La route calculait l'état ENTIER — toutes les manches, toutes leurs
    // notes — puis rendait le 403. L'arbitre avait reçu sa garde ; la lecture,
    // non. La salle de duel a été corrigée la veille, sa jumelle était restée.
    //
    // Le cache des questions sert de témoin : il ne se remplit que si
    // quelqu'un est allé les lire.
    const id = await startedMatch();
    await finishRound(id, 1, "host");

    viderCacheQuestions();
    const refus = await etatDuMatchPourLecteur(id, INTRUS);
    assert.equal(refus.quoi, "interdit");
    const manche = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    assert.equal(
      questionsEnCache(manche.questionIds).size,
      0,
      "les questions ont été chargées pour quelqu'un qui n'a pas droit au match",
    );

    assert.equal((await etatDuMatchPourLecteur(id, HOST)).quoi, "etat");
  });

  it("distingue un match qui n'existe pas d'un match qui n'est pas le sien", async () => {
    assert.equal((await etatDuMatchPourLecteur("match-imaginaire", HOST)).quoi, "introuvable");
  });
});

describe("l'arbitre du match", () => {
  it("lire cent fois ne crée aucune manche", async () => {
    // C'est toute la raison du découpage, et le duel l'avait fait avant :
    // LIRE l'état faisait avancer le match, donc l'arbitrage se trouvait
    // multiplié par le nombre de lecteurs — et l'on ne pouvait pas observer
    // un match sans le pousser.
    const id = await startedMatch();
    await finishRound(id, 1, "host");

    for (let i = 0; i < 100; i++) await readDuelMatchState(id);
    const apres = (await readDuelMatchState(id))!;
    assert.equal(apres.rounds[1].sessionId, null, "la lecture a créé la manche suivante");
    assert.equal((await matchRow(id)).status, "waiting", "la lecture a changé le statut du match");
  });

  it("ne renote pas une manche terminée à chaque lecture", async () => {
    // La salle sonde chaque seconde, et rechargeait les réponses de toutes
    // les manches jouées pour rejouer leur score — un BO7 en fin de match,
    // c'est cent quarante réponses renotées par seconde et par joueur, pour
    // un verdict qui ne changera plus.
    //
    // Effacer les réponses d'une manche terminée est la preuve qu'on ne les
    // relit plus : sans cache, la manche repasserait à égalité.
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    const avant = (await readDuelMatchState(id))!;
    assert.equal(avant.hostWins, 1);

    const session = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    await db.delete(duelAnswer).where(eq(duelAnswer.duelSessionId, session.id)).run();

    const apres = (await readDuelMatchState(id))!;
    assert.equal(apres.hostWins, 1, "la manche a été renotée");
    assert.equal(apres.rounds[0].hostPoints, avant.rounds[0].hostPoints);
    assert.equal(apres.rounds[0].winner, "host");
  });

  it("l'arbitre, lui, la crée", async () => {
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    await refereeDuelMatch(id);
    assert.notEqual((await readDuelMatchState(id))!.rounds[1].sessionId, null);
  });

  it("crée la manche suivante une fois la précédente terminée", async () => {
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    const state = (await getDuelMatchState(id))!;
    assert.equal(state.status, "playing");
    assert.equal(state.hostWins, 1);
    assert.equal(state.rounds[1].sessionId !== null, true, "la manche 2 devrait avoir été créée");
  });

  it("ne crée pas la manche suivante pour un étranger au match", async () => {
    // La route rend bien un 403, mais après coup : un connecté qui n'est pas
    // du match créait la manche suivante avant de se le voir refuser. Même
    // règle que doitArbitrer côté duel — on autorise, puis on agit.
    const id = await startedMatch();
    await finishRound(id, 1, "host");

    const vuParLIntrus = (await getDuelMatchState(id, INTRUS))!;
    assert.equal(vuParLIntrus.rounds[1].sessionId, null, "la manche 2 n'avait pas à être créée");

    const vuParLHote = (await getDuelMatchState(id, HOST))!;
    assert.ok(vuParLHote.rounds[1].sessionId, "un joueur du match, lui, arbitre");
  });

  it("arrête de créer des manches dès qu'un joueur a gagné le match", async () => {
    const id = await startedMatch();
    await finishRound(id, 1, "guest");
    await getDuelMatchState(id);
    await finishRound(id, 2, "guest");
    const state = (await getDuelMatchState(id))!;

    assert.equal(state.matchWinner, "guest");
    assert.equal(state.status, "finished");
    assert.equal(state.roundsToWin, 2);
    assert.equal(state.rounds[2].sessionId, null, "la manche 3 ne doit jamais être créée");
  });

  it("ne renvoie jamais vers une manche qui n'existe pas", async () => {
    // La régression : à 0–2 en BO3 le match est fini, la manche 3 n'existe
    // pas, et activeRound pointait quand même dessus — la salle restait
    // bloquée sur « Préparation de la manche… », résultat inatteignable.
    const id = await startedMatch();
    await finishRound(id, 1, "guest");
    await getDuelMatchState(id);
    await finishRound(id, 2, "guest");
    const state = (await getDuelMatchState(id))!;

    assert.equal(state.activeRound, 2);
    assert.notEqual(state.rounds[state.activeRound - 1].sessionId, null);
  });

  it("laisse la manche terminée entièrement consultable pendant que la suivante se prépare", async () => {
    // Le contrat dont dépend la salle : elle reste sur la manche qu'on vient
    // de finir pour en jouer le reveal, pendant que l'arbitre prépare la
    // suivante en fond. Les deux manches doivent donc coexister dans l'état.
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    const state = (await getDuelMatchState(id))!;

    assert.equal(state.rounds[0].status, "finished");
    assert.notEqual(state.rounds[0].sessionId, null);
    assert.equal(state.rounds[0].winner, "host");
    assert.notEqual(state.rounds[1].sessionId, null, "la manche suivante est prête sans effacer la précédente");
  });

  it("désigne la manche en cours tant que le match n'est pas joué", async () => {
    const id = await startedMatch(5);
    assert.equal((await getDuelMatchState(id))!.activeRound, 1);
    await finishRound(id, 1, "host");
    assert.equal((await getDuelMatchState(id))!.activeRound, 2);
  });

  it("va au bout des manches et conclut à l'égalité si personne ne prend l'avantage", async () => {
    const id = await startedMatch();
    for (const round of [1, 2, 3]) {
      await getDuelMatchState(id);
      await finishRound(id, round, "draw");
    }
    const state = (await getDuelMatchState(id))!;
    assert.equal(state.matchWinner, "draw");
    assert.equal(state.status, "finished");
    assert.equal(state.hostWins, 0);
    assert.equal(state.guestWins, 0);
  });

  it("attribue le match à qui a gagné le plus de manches quand le seuil n'est jamais atteint", async () => {
    // Un format impair désigne normalement un vainqueur avant la fin — sauf
    // si des manches sont nulles. Une seule suffit à épuiser le budget sans
    // que personne n'atteigne le seuil, et le match était alors déclaré nul
    // quel que soit le décompte : un BO3 gagné 1–0 s'affichait « Match nul ».
    const id = await startedMatch();
    await finishRound(id, 1, "draw");
    await getDuelMatchState(id);
    await finishRound(id, 2, "host");
    await getDuelMatchState(id);
    await finishRound(id, 3, "draw");

    const state = (await getDuelMatchState(id))!;
    assert.equal(state.status, "finished");
    assert.equal(state.hostWins, 1);
    assert.equal(state.guestWins, 0);
    assert.equal(state.matchWinner, "host", "1–0 aux manches n'est pas un match nul");
  });

  it("reste nul quand les deux ont autant de manches", async () => {
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    await getDuelMatchState(id);
    await finishRound(id, 2, "guest");
    await getDuelMatchState(id);
    await finishRound(id, 3, "draw");

    const state = (await getDuelMatchState(id))!;
    assert.equal(state.matchWinner, "draw");
  });

  it("compte une manche abandonnée dans le budget sans créditer personne", async () => {
    const id = await startedMatch();
    const session = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    await db.update(duelSession).set({ status: "abandoned" }).where(eq(duelSession.id, session.id)).run();

    const state = (await getDuelMatchState(id))!;
    assert.equal(state.hostWins, 0);
    assert.equal(state.guestWins, 0);
    assert.equal(state.rounds[1].sessionId !== null, true, "le match continue sur la manche suivante");
  });

  it("porte le détail de chaque manche jouée, et rien pour celles qui ne le sont pas", async () => {
    // Le résumé n'avait que les points : ses cartes se réduisaient à deux
    // nombres et ne disaient rien de la manche.
    const id = await startedMatch();
    await finishRound(id, 1, "host");
    const state = (await getDuelMatchState(id))!;

    const jouee = state.rounds[0];
    assert.equal(jouee.questionCount, 3);
    assert.equal(jouee.hostCorrect, 3, "l'hôte a répondu juste aux trois questions");
    assert.equal(jouee.guestCorrect, 0);
    assert.equal(jouee.hostBestCombo, 3, "trois bonnes réponses d'affilée");

    const aVenir = state.rounds[2];
    assert.equal(aVenir.sessionId, null);
    assert.equal(aVenir.hostCorrect, null);
    assert.equal(aVenir.questionCount, null, "une manche non créée n'annonce même pas sa longueur");
  });

  it("porte les figures du salon jusqu'au résumé du match", async () => {
    const id = await startedMatch();
    const manche1 = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    await db
      .update(duelSession)
      .set({ hostAvatar: "renard", guestAvatar: "poulpe" })
      .where(eq(duelSession.id, manche1.id))
      .run();

    const state = (await getDuelMatchState(id))!;
    assert.equal(state.hostAvatar, "renard");
    assert.equal(state.guestAvatar, "poulpe");
  });

  it("ne divulgue pas le thème d'une manche qui n'a pas commencé", async () => {
    const id = await startedMatch();
    const state = (await getDuelMatchState(id))!;
    assert.equal(typeof state.rounds[0].theme, "string", "la manche en cours annonce son thème");
    assert.equal(state.rounds[1].theme, null);
    assert.equal(state.rounds[2].theme, null);
    // …alors que le programme complet est bien décidé en base depuis la création.
    const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!;
    assert.equal(match.themes.filter(Boolean).length, 3);
  });

  it("réclame une victoire de plus qu'un BO3 pour un BO5", async () => {
    const id = await startedMatch(5);
    assert.equal((await getDuelMatchState(id))!.roundsToWin, 3);
  });
});

describe("créer un Playoffs — des réglages bornés", () => {
  it("ramène un format inconnu au BO3, et un chrono nul au plus court — la création est une adresse", async () => {
    const { id } = await createDuelMatch(HOST, { maxRounds: 1000, roundQuestions: 500, timerSeconds: 0 });
    const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!;
    assert.equal(match.maxRounds, 3);
    assert.equal(match.roundQuestions, 20);
    assert.equal(match.timerSeconds, 5);
    assert.equal(match.themes.length, 3, "un thème par manche jouable, pas mille");
  });
});

describe("les questions d'un Playoffs ne reviennent pas d'une manche à l'autre", () => {
  it("même quand cinq parties jouées entre-temps ont fait sortir la manche 1 de la fenêtre", async () => {
    // Huit questions, quatre par manche : sans exclusion, deux manches
    // tirées au hasard ne sont disjointes qu'une fois sur soixante-dix.
    await seedThemes([{ slug: "cg-petit", name: "Petit", questions: 8 }]);
    const id = await startedMatch(3, { roundQuestions: 4, themeMode: "manual", themes: ["cg-petit", "cg-petit", "cg-petit"] });
    // Cinq parties d'autres joueurs, plus récentes : la fenêtre des cinq
    // dernières ne voit plus la manche 1. C'est la situation d'un BO7 à sa
    // sixième manche, ou d'une soirée où d'autres jouent en parallèle.
    for (let i = 0; i < 5; i++) {
      await db
        .insert(duelSession)
        .values({ code: `aut${i}`, hostUsername: `autre${i}`, questionIds: ["ailleurs"], createdAt: new Date(Date.now() + 60_000 + i) })
        .run();
    }
    await finishRound(id, 1, "host");
    await refereeDuelMatch(id);

    const manche = async (round: number) =>
      (await db.select().from(duelSession).where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, round))).get())!;
    const [une, deux] = [await manche(1), await manche(2)];
    assert.ok(deux, "la manche 2 aurait dû être créée");
    const communes = deux.questionIds.filter((q) => une.questionIds.includes(q));
    assert.deepEqual(communes, [], "des questions de la manche 1 sont revenues en manche 2");
  });
});

describe("rejoindre un Playoffs", () => {
  it("s'ouvre avec le code du match, et installe l'invité sur la manche 1", async () => {
    // Le code à partager est celui de duel_match. La salle affichait celui de
    // la manche, que cette recherche ne trouve pas.
    const { id, code } = await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    assert.deepEqual(await joinDuelMatch(code, GUEST), { id });

    const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!;
    assert.equal(match.guestUsername, GUEST);
    const manche = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    assert.equal(manche.guestUsername, GUEST, "la manche déjà créée doit recevoir l'invité");
  });

  it("tolère un code saisi en minuscules ou entouré d'espaces", async () => {
    const { id, code } = await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    assert.deepEqual(await joinDuelMatch("  " + code.toLowerCase() + " ", GUEST), { id });
  });

  it("refuse un code inconnu", async () => {
    assert.deepEqual(await joinDuelMatch("ZZZZZ", GUEST), { error: "not_found" });
  });

  it("se rejoint aussi sans code, sur les derniers en attente", async () => {
    await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    const rejoint = await joinLatestDuelMatch(GUEST);
    assert.ok(!("error" in rejoint), "des Playoffs en attente devraient avoir été trouvés");

    const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, rejoint.id)).get())!;
    assert.equal(match.guestUsername, GUEST);
    assert.notEqual(match.hostUsername, GUEST, "on ne rejoint pas ses propres Playoffs");
    const manche = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, rejoint.id), eq(duelSession.matchRound, 1)))
      .get())!;
    assert.equal(manche.guestUsername, GUEST, "la manche 1 reçoit l'invité comme avec un code");
  });

  it("ne propose jamais à l'hôte ses propres Playoffs", async () => {
    await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    const rejoint = await joinLatestDuelMatch(HOST);
    if (!("error" in rejoint)) {
      const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, rejoint.id)).get())!;
      assert.notEqual(match.hostUsername, HOST);
    }
  });

  it("garde les comptes de démo entre eux, et renvoie not_found faute de candidat", async () => {
    // Les comptes de démo jouent sur le pool local : leur proposer les
    // Playoffs d'un compte réel les enverrait sur des questions qu'ils
    // n'auront jamais. Aucun hôte de démo ici, donc rien à rejoindre.
    assert.deepEqual(await joinLatestDuelMatch("demo:Zoé|f00d01"), { error: "not_found" });
  });
});

describe("le tirage des thèmes", () => {
  const themesOf = async (id: string) =>
    (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!.themes;

  it("tire un thème différent par manche par défaut", async () => {
    const themes = await themesOf(await startedMatch(3));
    assert.equal(themes.length, 3);
    assert.equal(new Set(themes).size, 3, `attendu 3 thèmes distincts, obtenu ${JSON.stringify(themes)}`);
  });

  it("laisse une manche sans thème quand on la veut ouverte à tout", async () => {
    // « Toutes les matières » n'est pas un thème : c'est l'absence de filtre,
    // et la manche pioche alors dans tout le corpus.
    const themes = await themesOf(
      await startedMatch(3, { themeMode: "manual", themes: [ALL_THEMES, "cg-qcm", RANDOM_THEME] }),
    );
    assert.equal(themes[0], null);
    assert.equal(themes[1], "cg-qcm");
    assert.equal(typeof themes[2], "string", "la troisième est tirée au sort");
  });

  it("respecte les thèmes choisis et tire ceux laissés au hasard", async () => {
    const id = await startedMatch(3, {
      themeMode: "manual",
      themes: ["cg-geographie", RANDOM_THEME, "cg-histoire"],
    });
    const themes = await themesOf(id);
    assert.equal(themes[0], "cg-geographie");
    assert.equal(themes[2], "cg-histoire");
    assert.ok(themes[1], "la manche laissée au hasard doit quand même recevoir un thème");
  });

  it("tire un thème pour toute manche laissée vide en mode manuel", async () => {
    const themes = await themesOf(await startedMatch(3, { themeMode: "manual", themes: ["cg-sciences"] }));
    assert.equal(themes[0], "cg-sciences");
    assert.ok(themes[1] && themes[2], "les manches non renseignées sont tirées au sort");
  });

  it("tire les questions d'une manche dans le thème de cette manche", async () => {
    const id = await startedMatch(3, { themeMode: "manual", themes: ["cg-sciences", RANDOM_THEME, RANDOM_THEME] });
    const session = (await db
      .select()
      .from(duelSession)
      .where(and(eq(duelSession.matchId, id), eq(duelSession.matchRound, 1)))
      .get())!;
    assert.equal(session.theme, "cg-sciences");
    assert.ok(
      session.questionIds.every((q) => q.startsWith("cg-sciences-")),
      `questions hors thème : ${JSON.stringify(session.questionIds)}`,
    );
  });
});

describe("abandonDuelMatch", () => {
  it("ignore l'abandon demandé par un tiers", async () => {
    const id = await startedMatch();
    await abandonDuelMatch(id, INTRUS);
    assert.equal((await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!.status, "waiting");
  });

  it("n'abandonne pas un match déjà joué", async () => {
    // Le résumé d'un match se lit sur un match « finished » : le passer à
    // « abandoned » le rendait inaccessible aux deux joueurs.
    const { id, code } = await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    await joinDuelMatch(code, GUEST);
    await db.update(duelMatch).set({ status: "finished" }).where(eq(duelMatch.id, id)).run();
    await abandonDuelMatch(id, HOST);
    assert.equal((await matchRow(id)).status, "finished");
  });

  it("ne fait pas de l'hôte son propre invité", async () => {
    const { id, code } = await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    assert.deepEqual(await joinDuelMatch(code, HOST), { id }, "l'hôte doit retomber sur son propre match");
    assert.equal((await matchRow(id)).guestUsername, null, "l'hôte a été inscrit comme invité");
  });

  it("ne fait entrer personne dans un match abandonné", async () => {
    const { id, code } = await createDuelMatch(HOST, { maxRounds: 3, roundQuestions: 3 });
    await abandonDuelMatch(id, HOST);
    assert.deepEqual(await joinDuelMatch(code, GUEST), { error: "not_found" });
  });

  it("abandonne le match et les manches encore ouvertes", async () => {
    const id = await startedMatch();
    await abandonDuelMatch(id, GUEST);
    assert.equal((await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!.status, "abandoned");
    const sessions = await db.select().from(duelSession).where(eq(duelSession.matchId, id)).all();
    assert.ok(sessions.every((s) => s.status === "abandoned"));
  });
});

describe("le tirage aléatoire respecte le mode du match", () => {
  it("ne tire jamais un thème dépourvu de questions dans ce mode", async () => {
    // cg-solo-libre ne porte que du texte libre : un match en QCM ne doit
    // jamais le tirer, sans quoi la manche n'a plus rien à piocher — et pour
    // une manche créée par l'arbitre, l'exception gèlerait la salle.
    await seedThemes([{ slug: "cg-solo-libre", name: "Libre pur", questions: 12, mode: "libre" }]);
    for (let essai = 0; essai < 12; essai++) {
      const { id } = await createDuelMatch(HOST, { maxRounds: 5, roundQuestions: 3, mode: "qcm" });
      const match = (await db.select().from(duelMatch).where(eq(duelMatch.id, id)).get())!;
      assert.equal(
        match.themes.includes("cg-solo-libre"),
        false,
        `thème sans question QCM tiré : ${JSON.stringify(match.themes)}`,
      );
    }
  });
});
