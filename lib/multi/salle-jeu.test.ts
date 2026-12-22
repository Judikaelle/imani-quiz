import { lireFigure, paireDe } from "@/lib/figure/figure";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq, sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { BORNES } from "@/lib/duel/bornes";
import { AVANCE_DU_DEPART_MS, DUEL_COUNTDOWN_SECONDS, DUEL_STAKE_GRACE_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { lectureDe } from "@/lib/duel/lecture";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { CARACTERES, caractereDe, estBot, usernameDuBot } from "./bots";
import { etatDePartiePourLecteur } from "./etat";
import { arbitrerPartie, miserMulti, repondreMulti } from "./jeu";
import { MULTI_MAX_JOUEURS, plafondDe } from "./regles";
import { dureeDuBalayage, REPLI_D_ARBITRAGE_ROYALE_MS, TOLERANCE_D_ARRIVEE_MS } from "./royale";
import { MAX_PAS_DE_TRAJET } from "./trajet";
import { creerPartie, lancerPartie, membreDe, modifierReglagesPartie, quitterPartie, rejoindreDernierePartie, rejoindrePartie } from "./salle";

/**
 * Le salon et le jeu d'une partie à plusieurs, contre une vraie base.
 *
 * Le pool de démonstration suffit : ces gardes ne regardent pas le contenu,
 * et des comptes de démo n'ont besoin d'aucun thème semé.
 */
const HOTE = "demo:Pierre|aaa111";
const INVITE = "demo:Tony|bbb222";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const lirePartie = async (partieId: string) => (await db.select().from(partie).where(eq(partie.id, partieId)).get())!;

/** Une partie à deux, lancée, la première question ouverte depuis une seconde. */
async function partieLancee() {
  const { id, code } = await creerPartie(HOTE, { count: 3 });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - 1_000) })
    .where(eq(partie.id, id))
    .run();
  const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
  return { id, questionId: p.questionIds[0] };
}

const reponseDe = (partieId: string, username: string) =>
  db
    .select()
    .from(partieReponse)
    .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.username, username)))
    .get();

/**
 * Une proposition de la question, telle que l'écran l'afficherait.
 *
 * Pas « peu importe » : repondreMulti refuse un choix qui n'est pas une
 * proposition, et les tests qui vérifient un REFUS — d'un éliminé, d'un
 * retard — passeraient alors pour une autre raison que la leur, sans plus
 * pouvoir échouer.
 */
const unChoix = async (questionId: string) => (await getQuestionsByIds([questionId])).get(questionId)!.choices![0];

describe("miserMulti — la certitude", () => {
  it("refuse une certitude qui n'est pas l'un des cinq niveaux — le barème rendrait NaN", async () => {
    const { id, questionId } = await partieLancee();
    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    await miserMulti(id, HOTE, questionId, "absolument" as never);
    assert.equal((await reponseDe(id, HOTE))?.confidence, null);
  });

  it("accepte l'un des cinq niveaux", async () => {
    const { id, questionId } = await partieLancee();
    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    await miserMulti(id, HOTE, questionId, "high");
    assert.equal((await reponseDe(id, HOTE))?.confidence, "high");
  });
});

describe("lancerPartie — le départ de la première question", () => {
  it("n'est pas antidaté par la troncature de la colonne", async () => {
    // La colonne est à la seconde : écrit avec new Date(…), le départ relu
    // perdait jusqu'à 999 ms, pris sur le « 3, 2, 1 » et la lecture.
    const { id, code } = await creerPartie(HOTE, { count: 3 });
    await rejoindrePartie(code, INVITE);
    const avant = Date.now();
    await lancerPartie(id, HOTE);
    const p = await lirePartie(id);
    const enonce = (await getQuestionsByIds([p.questionIds[0]])).get(p.questionIds[0])!.question;
    const prevu = avant + AVANCE_DU_DEPART_MS + lectureDe(enonce);
    assert.ok(p.questionStartedAt!.getTime() >= prevu, `départ relu ${prevu - p.questionStartedAt!.getTime()} ms trop tôt`);
  });

  it("annonce une table de 2 à 8, mais laisse la royale à son « 3, 2, 1 »", async () => {
    // Le départ d'une table s'annonce et finit sur la phrase de la confiance :
    // il est daté plus tôt d'autant (AVANCE_DU_DEPART_MS). La royale n'en
    // montre rien (momentDuDepart sans `aPlusieurs`) : la dater aussi tôt lui
    // ferait compter 7, 6, 5, 4.
    const avance = async (mode: "classique" | "royale") => {
      const { id, code } = await creerPartie(HOTE, { count: 3, mode });
      await rejoindrePartie(code, INVITE);
      const avant = Date.now();
      await lancerPartie(id, HOTE);
      const p = await lirePartie(id);
      const enonce = (await getQuestionsByIds([p.questionIds[0]])).get(p.questionIds[0])!.question;
      return p.questionStartedAt!.getTime() - avant - lectureDe(enonce);
    };
    const table = await avance("classique");
    const royale = await avance("royale");
    assert.ok(table >= AVANCE_DU_DEPART_MS && table < AVANCE_DU_DEPART_MS + 1_500, `table : ${table} ms`);
    assert.ok(royale >= DUEL_COUNTDOWN_SECONDS * 1000 && royale < DUEL_COUNTDOWN_SECONDS * 1000 + 1_500, `royale : ${royale} ms`);
  });
});

describe("creerPartie — des réglages bornés", () => {
  it("ramène un chrono nul au plus court, et ne fait pas asseoir plus de sept bots", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, timerSeconds: 0, bots: 99 });
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.timerSeconds, 5);
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, MULTI_MAX_JOUEURS);
  });
});

/**
 * Un `mode` que le jeu ne connaît pas, à la création.
 *
 * Un seul test, et c'est délibéré : le repli de `plafondDe` protège déjà
 * TOUT ce qui se compte (le plafond du salon, les bornes de bots, l'entrée),
 * et son propre test unitaire l'épingle en l'appelant directement. Les tests
 * d'entrée et de bots écrits ici passaient donc au vert sans ce correctif-ci
 * — mesuré — et ont été retirés plutôt que de rassurer pour rien.
 *
 * Ce qu'il reste à garder est la VALEUR ÉCRITE, que rien d'autre ne couvre :
 * sans normalisation à la création, le mot inventé s'installe dans la colonne
 * pour la vie de la partie.
 */
describe("creerPartie — un mode que le jeu ne connaît pas", () => {
  it("l'écrit `classique` en base, pour que rien en aval n'ait à le rattraper", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale-bis" as never });
    assert.equal((await lirePartie(id)).modeDeJeu, "classique");
  });
});

describe("creerPartie — les exemplaires de bots d'une royale", () => {
  it("assoit cinquante joueurs, l'hôte et quarante-neuf bots", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 49 });
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, plafondDe("royale"));
    assert.equal(assis.filter((j) => estBot(j.username)).length, plafondDe("royale") - 1);
  });

  it("ne laisse pas passer le plafond du mode, quoi qu'on lui envoie", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 999 });
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, plafondDe("royale"));
  });

  it("donne à chaque exemplaire un nom que caractereDe reconnaît — sinon jeu.ts l'écarte en silence", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 49 });
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    const bots = assis.filter((j) => estBot(j.username));
    for (const b of bots) assert.ok(caractereDe(b.username), `${b.username} : caractereDe ne le reconnaît pas`);
    assert.equal(new Set(bots.map((b) => b.username)).size, bots.length);
  });

  it("ne met pas deux joueurs sous la même silhouette : la grille sert à repérer la sienne d'un coup d'œil", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 49 });
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    // Tout le monde arrive avec sa figure, l'hôte compris : celle de son
    // compte. Couleur et forme ne se répètent pas.
    const figures = assis.map((j) => lireFigure(j.avatar));
    assert.ok(figures.every((f) => f !== null), `figures illisibles : ${assis.map((j) => j.avatar).join(", ")}`);
    const silhouettes = figures.map((f) => paireDe(f!));
    assert.equal(new Set(silhouettes).size, plafondDe("royale"), `silhouettes répétées : ${silhouettes.join(", ")}`);
  });
});

describe("creerPartie — viesInitiales bornées", () => {
  it("borne les vies distribuées comme count et bots — pas seulement au sol", async () => {
    // `Math.max(1, options.viesInitiales ?? 3)` laissait passer 9 999 tel
    // quel : la création est une action serveur (voir le commentaire de
    // BORNES dans lib/duel/bornes.ts), et une royale à 9 999 vies n'en est
    // plus une.
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: 9999 });
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.viesInitiales, BORNES.vies.max);
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.ok(
      assis.every((j) => j.vies === BORNES.vies.max),
      `vies distribuées hors bornes : ${assis.map((j) => j.vies).join(", ")}`,
    );
  });
});

describe("le salon — huit places, pas une de plus", () => {
  it("ne laisse pas deux arrivées simultanées dépasser huit", async () => {
    const { id, code } = await creerPartie(HOTE, { count: 3, bots: MULTI_MAX_JOUEURS - 2 });
    // Sept à table : il reste une place, et trois personnes la demandent
    // au même instant.
    await Promise.all(["demo:A|a1", "demo:B|b2", "demo:C|c3"].map((u) => rejoindrePartie(code, u)));
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, MULTI_MAX_JOUEURS);
  });
});

describe("rejoindreDernierePartie connaît le mode", () => {
  it("range chacun dans le salon de son mode — une royale et une classique ouvertes en même temps", async () => {
    // Le test qui prouve quelque chose : une seule partie ouverte ne
    // distingue rien, puisque sans filtre elle serait de toute façon la
    // seule candidate. Il en faut deux à la fois, une de chaque mode.
    //
    // D'autres tests de ce fichier laissent des salons `waiting` derrière eux
    // (créés sans être lancés). `created_at` est à la seconde (`unixepoch()`),
    // donc à égalité avec les deux salons d'ici — et rien ne garantit alors
    // que `desc(created_at)` les place devant. On referme ce qui traîne pour
    // que les deux salons de ce test soient les seuls candidats.
    await db.update(partie).set({ status: "abandoned" as const }).where(eq(partie.status, "waiting")).run();

    const { id: idRoyale } = await creerPartie(HOTE, { count: 3, mode: "royale" });
    const { id: idClassique } = await creerPartie("demo:Louise|ddd444", { count: 3 });

    const versLaRoyale = await rejoindreDernierePartie("demo:Zoe|eee555", "royale");
    const versLaClassique = await rejoindreDernierePartie("demo:Theo|fff666", "classique");

    assert.deepEqual(versLaRoyale, { id: idRoyale }, "un « Rejoindre » sans code, en royale, a atterri ailleurs");
    assert.deepEqual(versLaClassique, { id: idClassique }, "un « Rejoindre » sans code, en classique, a atterri ailleurs");
  });
});

/** Une royale à deux, lancée, première question ouverte depuis une seconde. */
async function royaleLancee(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: vies });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - 1_000) })
    .where(eq(partie.id, id))
    .run();
  const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
  return { id, questionId: p.questionIds[0] };
}

/**
 * Pose une réponse directement en base.
 *
 * Plutôt que de passer par `repondreMulti`, qui demanderait de connaître la
 * bonne réponse de la question tirée : ce qu'on vérifie ici est le décompte
 * des vies, pas le chemin d'une réponse.
 */
const poserUneReponse = (partieId: string, questionId: string, username: string, correct: boolean) =>
  db
    .insert(partieReponse)
    .values({ partieId, username, questionId, correct, choice: "x", answeredAtMs: 500, stakedAtMs: 600, confidence: "high" })
    .run();

/** Recule le départ de la question en cours de `ms`, sans arbitrer. */
async function reculer(partieId: string, ms: number) {
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - ms) })
    .where(eq(partie.id, partieId))
    .run();
}

/**
 * Le chrono EFFECTIF de la question en cours.
 *
 * Pas `timerSeconds` : questionTimerSeconds l'allonge sur les questions
 * longues, et le tirage change d'une exécution à l'autre. Un test qui
 * supposerait quinze secondes passerait ou non selon la question tombée — le
 * fichier rougissait environ une fois sur cinq, sur trois tests à la fois.
 *
 * Un seul endroit où ce calcul est écrit, et `reculerAuDelaDuChrono` en
 * dépend : la même correction avait dû être portée deux fois, et la seconde
 * copie avait été oubliée.
 */
async function limiteDe(partieId: string) {
  const p = await lirePartie(partieId);
  const qid = p.questionIds[p.currentIndex];
  const q = (await getQuestionsByIds([qid])).get(qid) ?? null;
  return questionTimerSeconds(q, p) * 1000;
}

/**
 * Recule l'horloge au-delà du chrono effectif de la question en cours ET de sa
 * grâce.
 *
 * La grâce n'est plus la règle d'une royale — `questionCloseRoyale` ferme au
 * chrono, sans rien attendre de plus. Elle reste indispensable ici parce que
 * cette aide sert aussi le Multijoueur classique, où `questionCloseMulti`
 * l'exige tant que tout le monde ne s'est pas engagé. Reculer plus que
 * nécessaire ne dérange aucune royale ; reculer moins figerait le classique.
 */
async function reculerAuDelaDuChrono(partieId: string) {
  await reculer(partieId, (await limiteDe(partieId)) + (DUEL_STAKE_GRACE_SECONDS + 1) * 1_000);
}

/** Recule l'horloge au-delà du chrono et de sa grâce, puis fait arbitrer l'hôte. */
async function fermerLaQuestion(partieId: string) {
  await reculerAuDelaDuChrono(partieId);
  await arbitrerPartie(partieId, HOTE);
}

describe("arbitrerPartie — les exemplaires jouent chacun pour soi", () => {
  it("ne fait pas répondre deux exemplaires d'un caractère à la même milliseconde", async () => {
    // Le filet du CÂBLAGE : `planDuBot` sait distinguer les exemplaires, mais
    // encore faut-il que jeu.ts lui passe le numéro qu'il vient de lire. Sans
    // ce test, le rendre à `1` laisse toute l'unité au vert.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 14 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const questionId = (await lirePartie(id)).questionIds[0];
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    const heures = new Map(
      (
        await db
          .select({ username: partieReponse.username, answeredAtMs: partieReponse.answeredAtMs })
          .from(partieReponse)
          .where(and(eq(partieReponse.partieId, id), eq(partieReponse.questionId, questionId)))
          .all()
      ).map((r) => [r.username, r.answeredAtMs] as const),
    );
    let compares = 0;
    const ensemble: string[] = [];
    for (const c of CARACTERES) {
      // Rouille laisse passer des questions, et chaque exemplaire pour son
      // compte : on ne compare que les paires qui ont toutes deux répondu.
      const un = heures.get(usernameDuBot(c.id));
      const deux = heures.get(usernameDuBot(c.id, 2));
      if (un === undefined || deux === undefined) continue;
      compares++;
      if (un === deux) ensemble.push(`${c.id} à ${un} ms`);
    }
    assert.ok(compares >= CARACTERES.length - 1, `${compares} paires comparées : il en faut pour que ce test dise quelque chose`);
    // UNE coïncidence est permise, et c'est du hasard : les instants sont des
    // millisecondes entières tirées dans une fenêtre d'une seconde et demie,
    // si bien que deux exemplaires tombent sur la même environ une partie sur
    // trois cents (mesuré sur vingt mille parties). L'assertion d'avant,
    // « jamais », faisait rougir la suite unitaire à ce rythme, sans défaut
    // dans le jeu. Le câblage cassé, lui, ne laisse aucun doute : sans le
    // numéro d'exemplaire, TOUTES les paires répondent ensemble.
    assert.ok(ensemble.length <= 1, `exemplaires qui répondent ensemble : ${ensemble.join(", ")}`);
  });
});

const viesDe = async (partieId: string) =>
  new Map(
    (
      await db
        .select({ username: partieJoueur.username, vies: partieJoueur.vies })
        .from(partieJoueur)
        .where(eq(partieJoueur.partieId, partieId))
        .all()
    ).map((r) => [r.username, r.vies] as const),
  );

/**
 * Le tour où chacun a perdu une vie pour la dernière fois.
 *
 * C'est la seule trace observable de qui a été COMPTÉ par le décompte : les
 * vies, elles, sont plancherées à zéro (`max(0, vies - 1)`), si bien qu'un
 * éliminé recompté à tort resterait à zéro et ne dirait rien.
 */
const toursPerdusDe = async (partieId: string) =>
  new Map(
    (
      await db
        .select({ username: partieJoueur.username, tour: partieJoueur.dernierTourPerdu })
        .from(partieJoueur)
        .where(eq(partieJoueur.partieId, partieId))
        .all()
    ).map((r) => [r.username, r.tour] as const),
  );

describe("une partie royale", () => {
  it("retire une vie à qui se trompe et à qui se tait, pas à qui a juste", async () => {
    const { id, questionId } = await royaleLancee(3);
    await poserUneReponse(id, questionId, HOTE, true);
    // L'invité ne pose rien du tout : muet.
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "une bonne réponse ne coûte rien");
    assert.equal(apres.get(INVITE), 2, "le silence coûte une vie");
  });

  it("n'applique aucun décompte à une partie classique", async () => {
    // La colonne existe sur toutes les parties ; seule la royale la consomme.
    const { id, questionId } = await partieLancee();
    await poserUneReponse(id, questionId, HOTE, false);
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "les vies ne bougent pas hors royale");
    assert.equal(apres.get(INVITE), 3);
  });

  it("ne coûte de vie à personne sur une question dont le contenu a disparu", async () => {
    // Hyphe peut retirer une question pendant la partie. Plus personne ne peut
    // alors y répondre — repondreMulti la refuse, les bots se taisent — et le
    // décompte comptait ce silence : toute la table perdait une vie, jusqu'à
    // l'élimination générale, sur une question que personne n'avait vue.
    const { id } = await royaleLancee(3);
    const p = await lirePartie(id);
    await db
      .update(partie)
      .set({ questionIds: p.questionIds.map((q, i) => (i === p.currentIndex ? "retiree-chez-hyphe" : q)) })
      .where(eq(partie.id, id))
      .run();
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "une question disparue a coûté une vie");
    assert.equal(apres.get(INVITE), 3, "une question disparue a coûté une vie");
    assert.equal((await lirePartie(id)).currentIndex, 1, "la partie ne passe pas à la question suivante");
  });
});

describe("repondreMulti — ce que le serveur retient, et quand", () => {
  it("dit si la réponse est retenue : oui dans les temps, non trop tard", async () => {
    // Le refus était muet : l'action se résolvait comme une réussite, et
    // l'écran gardait la tuile allumée sur une réponse que le serveur avait
    // jetée.
    const { id, questionId } = await royaleLancee(3);
    assert.equal(await repondreMulti(id, HOTE, questionId, await unChoix(questionId)), true);
    await reculer(id, (await limiteDe(id)) + 500);
    assert.equal(await repondreMulti(id, INVITE, questionId, await unChoix(questionId)), false);
  });

  it("date la réponse à son arrivée, pas après les lectures de la base", async (t) => {
    // L'heure n'était lue qu'après trois lectures — la partie, le membre, le
    // contenu, qui va à la base sur une instance froide. Un clic arrivé dans
    // les temps pouvait être jugé en retard, refusé sans un mot, et coûter une
    // vie.
    const { id, questionId } = await royaleLancee(3);
    const choix = await unChoix(questionId);
    const arrivee = (await lirePartie(id)).questionStartedAt!.getTime() + (await limiteDe(id)) - 100;
    // Une fonction asynchrone s'exécute d'un trait jusqu'à son premier
    // `await` : l'heure qu'elle lit avant de toucher à la base est celle de
    // l'arrivée, 100 ms avant la limite. Le temps passe ensuite pendant ses
    // lectures — une demi-seconde, et la limite est franchie.
    let maintenant = arrivee;
    t.mock.method(Date, "now", () => maintenant);
    const enCours = repondreMulti(id, HOTE, questionId, choix);
    maintenant = arrivee + 500;
    const retenue = await enCours;
    t.mock.restoreAll();

    assert.equal(retenue, true, "une réponse arrivée dans les temps a été refusée");
    assert.ok(await reponseDe(id, HOTE));
  });

  it("garde une réponse arrivée dans le dixième de seconde qui suit le chrono", async (t) => {
    // L'écran suit le chrono du serveur en retard de la latence descendante :
    // un clic donné dans les temps, à l'écran, arrivait après l'échéance, et
    // ce trajet coûtait une vie. Cent millisecondes de tolérance, décidées le
    // 4 octobre 2026 — et pas une de plus.
    const { id, questionId } = await royaleLancee(3);
    const choix = await unChoix(questionId);
    const echeance = (await lirePartie(id)).questionStartedAt!.getTime() + (await limiteDe(id));

    t.mock.method(Date, "now", () => echeance + TOLERANCE_D_ARRIVEE_MS);
    assert.equal(await repondreMulti(id, HOTE, questionId, choix), true, "une réponse arrivée dans la tolérance a été refusée");
    t.mock.restoreAll();
    t.mock.method(Date, "now", () => echeance + TOLERANCE_D_ARRIVEE_MS + 1);
    assert.equal(await repondreMulti(id, INVITE, questionId, choix), false, "la tolérance ne s'arrête pas");
    t.mock.restoreAll();

    // Le temps retenu ne dépasse pas le chrono : la tolérance rattrape le
    // trajet, elle n'allonge pas la question.
    assert.equal((await reponseDe(id, HOTE))?.answeredAtMs, await limiteDe(id));
  });

  it("ne ferme pas la question tant qu'une réponse peut encore y entrer", async (t) => {
    // Le meneur fermait dès l'échéance. Une réponse acceptée dans la
    // tolérance se serait écrite après le décompte des vies : la joueuse se
    // voyait répondre juste, et perdait une vie quand même.
    const { id, questionId } = await royaleLancee(3);
    const juste = (await getQuestionsByIds([questionId])).get(questionId)!.answer;
    const echeance = (await lirePartie(id)).questionStartedAt!.getTime() + (await limiteDe(id));

    // Le meneur passe pendant la tolérance, une réponse juste arrive juste après.
    t.mock.method(Date, "now", () => echeance + TOLERANCE_D_ARRIVEE_MS / 2);
    await arbitrerPartie(id, HOTE);
    assert.equal(await repondreMulti(id, HOTE, questionId, juste), true, "la question s'est fermée pendant la tolérance");
    t.mock.restoreAll();

    // Il repasse une fois la tolérance écoulée : la réponse compte.
    t.mock.method(Date, "now", () => echeance + TOLERANCE_D_ARRIVEE_MS + 1);
    await arbitrerPartie(id, HOTE);
    t.mock.restoreAll();
    assert.equal((await lirePartie(id)).currentIndex, 1, "la question ne s'est pas fermée après la tolérance");
    const vies = await viesDe(id);
    assert.equal(vies.get(HOTE), 3, "une réponse juste, acceptée, a coûté une vie");
    assert.equal(vies.get(INVITE), 2, "le silence n'a pas coûté sa vie");
  });

  it("refuse un choix qui n'est pas une proposition de la question", async () => {
    // La révélation d'une royale fait une tuile par choix distinct : un texte
    // inventé, envoyé à la main, s'affichait sur les cinquante écrans.
    const { id, questionId } = await royaleLancee(3);
    assert.equal(await repondreMulti(id, HOTE, questionId, "Abonnez-vous à ma chaîne"), false);
    assert.equal(await reponseDe(id, HOTE), undefined, "un texte inventé a été écrit en base");
  });
});

describe("repondreMulti — le trajet d'une réponse de royale", () => {
  const propositions = async (questionId: string) => (await getQuestionsByIds([questionId])).get(questionId)!.choices!;

  it("garde chaque case choisie, dans l'ordre, avec ce qui l'a choisie", async () => {
    // La scène de la trappe rejoue la sélection de chacun : sans ces pas, elle
    // ne saurait que la réponse finale, et un changement d'avis ne se verrait
    // pas.
    const { id, questionId } = await royaleLancee(3);
    const [a, b] = await propositions(questionId);
    await repondreMulti(id, HOTE, questionId, a, 400, "souris");
    await repondreMulti(id, HOTE, questionId, b, 700, "manette");
    const ligne = await reponseDe(id, HOTE);
    assert.equal(ligne?.choice, b);
    assert.deepEqual(
      (ligne?.trajet as { choix: string; entree: string }[]).map((p) => [p.choix, p.entree]),
      [
        [a, "souris"],
        [b, "manette"],
      ],
    );
  });

  it("date chaque pas comme la réponse : le temps retenu, pas celui qu'annonce l'écran", async () => {
    const { id, questionId } = await royaleLancee(3);
    const [a] = await propositions(questionId);
    await repondreMulti(id, HOTE, questionId, a, 400, "clavier");
    const ligne = await reponseDe(id, HOTE);
    assert.deepEqual(ligne?.trajet, [{ choix: a, ms: ligne?.answeredAtMs, entree: "clavier" }]);
  });

  it("une entrée inconnue est écrite comme une souris — le trajet ne garde que ce que la scène sait rejouer", async () => {
    const { id, questionId } = await royaleLancee(3);
    const [a] = await propositions(questionId);
    await repondreMulti(id, HOTE, questionId, a, 400, "<script>");
    assert.equal((await reponseDe(id, HOTE))?.trajet && ((await reponseDe(id, HOTE))!.trajet as { entree: string }[])[0].entree, "souris");
  });

  it("cesse d'allonger le trajet passé la borne, mais met toujours la réponse à jour", async () => {
    const { id, questionId } = await royaleLancee(3);
    const [a, b] = await propositions(questionId);
    for (let i = 0; i < MAX_PAS_DE_TRAJET + 3; i++) await repondreMulti(id, HOTE, questionId, i % 2 ? b : a, 100 + i, "souris");
    const ligne = await reponseDe(id, HOTE);
    assert.equal((ligne?.trajet as unknown[]).length, MAX_PAS_DE_TRAJET);
    assert.equal(ligne?.choice, (MAX_PAS_DE_TRAJET + 2) % 2 ? b : a);
  });

  it("n'écrit pas de trajet hors royale : seule sa scène le rejoue", async () => {
    const { id, questionId } = await partieLancee();
    await repondreMulti(id, HOTE, questionId, await unChoix(questionId), 400, "souris");
    assert.equal((await reponseDe(id, HOTE))?.trajet ?? null, null);
  });
});

describe("le chrono d'une royale est fixe", () => {
  it("ferme la question à l'échéance, sans attendre la grâce", async () => {
    // Personne n'a posé de certitude — la royale n'en mise pas. questionCloseMulti
    // attendrait donc limitMs + 45 s, et le client qui vise sa charnière à
    // l'échéance trouverait la question ouverte trois quarts de minute.
    const { id, questionId } = await royaleLancee(3);
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: HOTE, questionId, correct: true, choice: "x", answeredAtMs: 500, confidence: null })
      .run();
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 1, "la question n'a pas tourné à son échéance");
  });

  it("ne ferme pas avant l'échéance, même quand tout le monde a répondu et engagé", async () => {
    // Les bots posent bel et bien une certitude en écrivant : sans cette
    // règle, une table de bots fermerait chaque question au quart du chrono,
    // à un instant qu'aucun client ne peut prévoir.
    const { id, questionId } = await royaleLancee(3);
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 0, "la question a tourné avant son chrono");
  });

  it("laisse au Multijoueur classique sa fermeture au dernier engagement", async () => {
    const { id, questionId } = await partieLancee();
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await arbitrerPartie(id, HOTE);

    assert.equal((await lirePartie(id)).currentIndex, 1, "le classique a perdu sa fermeture anticipée");
  });
});

describe("quand le meneur a fermé son onglet", () => {
  it("laisse un autre joueur reprendre l'arbitrage passé le repli", async () => {
    // Le pire cas du mécanisme : personne n'arbitre à la charnière, et les
    // quarante-neuf autres reçoivent « pas encore ». meneurDe ne voit pas
    // partir un onglet fermé — il ne filtre que `abandonne` — donc le repli
    // est le seul filet.
    const { id } = await royaleLancee(3);
    const limite = await limiteDe(id);

    await reculer(id, limite + 1_000);
    await arbitrerPartie(id, INVITE);
    assert.equal((await lirePartie(id)).currentIndex, 0, "l'invité a arbitré avant le repli");

    await reculer(id, limite + REPLI_D_ARBITRAGE_ROYALE_MS + 1_000);
    await arbitrerPartie(id, INVITE);
    assert.equal((await lirePartie(id)).currentIndex, 1, "personne n'a repris la main après le repli");
  });
});

describe("un éliminé ne joue plus, mais reste à table", () => {
  it("refuse la réponse d'un joueur éliminé, sans lever", async () => {
    // Un onglet resté ouvert, ou une requête forgée : le serveur doit se taire
    // et ne rien écrire. Lever ferait remonter une erreur à quelqu'un qui n'a
    // rien fait de mal — il regarde, c'est tout.
    const { id, questionId } = await royaleLancee(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    await repondreMulti(id, INVITE, questionId, await unChoix(questionId));

    assert.equal(await reponseDe(id, INVITE), undefined, "un éliminé n'écrit pas de réponse");
  });

  it("laisse un éliminé lire l'état de la partie", async () => {
    // C'est la moitié du mode : on continue de regarder.
    const { id } = await royaleLancee(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();
    const vu = await etatDePartiePourLecteur(id, INVITE);
    assert.notEqual(vu.quoi, "interdit", "l'éliminé garde le droit de regarder");
  });
});

describe("l'état dit les vies", () => {
  it("dit à l'éliminé qu'il l'est, et donne les vies de chacun", async () => {
    const { id } = await royaleLancee(2);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.jeSuisElimine, true, "l'éliminé ne le sait pas");
    assert.equal(lu.etat.mesVies, 0);
    assert.equal(lu.etat.joueurs.find((j) => j.username === HOTE)?.vies, 2);
    assert.equal(lu.etat.joueurs.find((j) => j.username === HOTE)?.elimine, false);
  });

  it("ne dit éliminé de personne en Multijoueur classique", async () => {
    // La colonne `vies` existe sur toutes les parties et personne n'y touche
    // hors royale : sans la garde du mode, un joueur classique passerait pour
    // éliminé sur une valeur qui ne veut rien dire chez lui.
    const { id } = await partieLancee();
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.jeSuisElimine, false);
    assert.equal(lu.etat.joueurs.find((j) => j.username === INVITE)?.elimine, false);
  });
});

describe("l'état dit le mode de JEU, pas seulement le type de question", () => {
  it("dit royale pour une royale", async () => {
    const { id } = await royaleLancee(2);
    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.modeDeJeu, "royale");
  });

  it("dit classique pour une partie rapide — et `mode` reste le type de question, sans rapport", async () => {
    const { id } = await partieLancee();
    const lu = await etatDePartiePourLecteur(id, INVITE);
    if (lu.quoi !== "etat") return assert.fail(`lecture refusée : ${lu.quoi}`);
    assert.equal(lu.etat.modeDeJeu, "classique");
    assert.equal(lu.etat.mode, "qcm");
  });
});

describe("le décompte des vies ne s'applique qu'une fois par tour", () => {
  it("résiste à plusieurs arbitres qui se croisent", async () => {
    // `doitArbitrerMulti` rend vrai pour TOUT joueur actif passé le chrono et
    // REPLI_D_ARBITRAGE_ROYALE_MS — et c'est le cas normal en royale, où la
    // question expire presque toujours. Les sondages de la seconde de
    // l'échéance arbitrent donc tous. Les autres écritures posées avant la
    // garde de concurrence sont idempotentes (onConflictDoNothing, where
    // stakedAtMs is null) ; le décompte doit l'être aussi, sinon trois
    // arbitres coûtent trois vies.
    const { id } = await royaleLancee(3);
    await reculerAuDelaDuChrono(id);

    // Personne n'a répondu : les deux perdent une vie, et une seule.
    await Promise.all([arbitrerPartie(id, HOTE), arbitrerPartie(id, INVITE), arbitrerPartie(id, HOTE)]);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 2, "l'hôte a perdu plus d'une vie sur un seul tour");
    assert.equal(apres.get(INVITE), 2, "l'invité a perdu plus d'une vie sur un seul tour");
  });
});

const TIERS = "demo:Zoe|ccc333";

/** Une royale à trois, lancée, première question ouverte. */
async function royaleATrois(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: vies });
  await rejoindrePartie(code, INVITE);
  await rejoindrePartie(code, TIERS);
  await lancerPartie(id, HOTE);
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - 1_000) })
    .where(eq(partie.id, id))
    .run();
  const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
  return { id, questionId: p.questionIds[0] };
}

describe("un éliminé est sorti du tour", () => {
  it("ne compte plus celui qui vient de tomber à zéro parmi ceux qui perdent une vie", async () => {
    // La protection est `enJeu = survivants(joueurs)` dans arbitrerPartie :
    // avec `joueursActifs`, un éliminé repasse dans perdentUneVie à chaque
    // tour. Ses vies n'en diraient rien — l'écriture est `max(0, vies - 1)`,
    // zéro reste zéro — mais il serait redaté, et un tour où personne d'autre
    // ne se trompe déclencherait quand même le décompte. C'est ce que la
    // version précédente de ce test prétendait garder en partant de zéro vie
    // pour attendre zéro : elle ne pouvait pas rougir.
    const { id, questionId } = await royaleATrois(3);
    // UNE vie au tiers joueur, trois aux autres : il faut qu'il tombe au
    // premier tour, et qu'il reste deux survivants pour qu'il y en ait un
    // second à observer.
    await db
      .update(partieJoueur)
      .set({ vies: 1 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, TIERS)))
      .run();

    // Tour 0 : les deux autres répondent juste, le tiers se tait et tombe.
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    const apresTour0 = await lirePartie(id);
    assert.equal(apresTour0.currentIndex, 1, "la question n'a pas tourné au chrono");
    assert.equal((await viesDe(id)).get(TIERS), 0, "le silence n'a pas coûté sa dernière vie");
    assert.equal((await toursPerdusDe(id)).get(TIERS), 0, "la vie perdue n'a pas été datée du tour 0");

    // Tour 1 : l'éliminé se tait encore — repondreMulti le lui impose. L'invité
    // se tait aussi, et c'est voulu : c'est lui qui déclenche le décompte du
    // tour. Sans perdant, aucune écriture ne partirait et l'assertion suivante
    // ne prouverait rien.
    await poserUneReponse(id, apresTour0.questionIds[1], HOTE, true);
    await reculer(id, (await limiteDe(id)) + 1_000);
    await arbitrerPartie(id, HOTE);

    const vies = await viesDe(id);
    assert.equal((await lirePartie(id)).currentIndex, 2, "la question n'a pas tourné au chrono");
    assert.equal(vies.get(INVITE), 2, "le décompte du tour 1 n'a pas eu lieu — le reste ne prouve rien");
    assert.equal((await toursPerdusDe(id)).get(TIERS), 0, "l'éliminé a été recompté au tour 1");
    assert.equal(vies.get(TIERS), 0, "l'éliminé est repassé par le décompte");
  });

  it("ne laisse pas un bot éliminé continuer à répondre", async () => {
    // Les bots écrivent directement dans partie_reponse, sans passer par
    // repondreMulti : la garde de l'éliminé ne les attrape pas.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 2 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    const mort = (await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all()).find((x) =>
      x.username.startsWith("bot:"),
    )!.username;
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, mort)))
      .run();
    await db
      .update(partie)
      .set({ questionStartedAt: new Date(Date.now() - (p.timerSeconds + 1) * 1_000) })
      .where(eq(partie.id, id))
      .run();

    await arbitrerPartie(id, HOTE);

    assert.equal(await reponseDe(id, mort), undefined, "un bot éliminé a quand même répondu");
  });
});

describe("une royale n'a pas la table du Multijoueur", () => {
  it("assoit bien plus de huit personnes", async () => {
    // `plafondDe("royale")` ne servait à rien : `entrer` ne passait pas le mode
    // à `deciderEntreeMulti`, et `prendreUnePlace` comptait contre la
    // constante du mode classique. Le livrable de la tâche 1 était
    // inatteignable, et le journal l'annonçait fait.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale" });
    await Promise.all(
      Array.from({ length: 14 }, (_, i) => rejoindrePartie(code, `demo:J${i}|x${i}${i}${i}`)),
    );
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, 15, "la royale s'est arrêtée au plafond du Multijoueur");
  });

  it("laisse le Multijoueur à huit", async () => {
    const { id, code } = await creerPartie(HOTE, { count: 3 });
    await Promise.all(Array.from({ length: 14 }, (_, i) => rejoindrePartie(code, `demo:K${i}|y${i}${i}${i}`)));
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    assert.equal(assis.length, 8);
  });

  it("distribue les mêmes vies à qui arrive par le code qu'à qui a ouvert la partie", async () => {
    // `creerPartie` posait `vies` sur ses propres lignes ; tous les autres
    // entrent par `prendreUnePlace`, qui ne l'écrivait pas — une royale à cinq
    // vies se jouait à cinq pour l'hôte et à trois pour tout le monde.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: 5 });
    await rejoindrePartie(code, INVITE);
    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 5);
    assert.equal(apres.get(INVITE), 5, "l'arrivant n'a pas reçu les vies de la partie");
  });
});

describe("la fin d'une royale quand quelqu'un s'en va", () => {
  it("couronne le dernier debout au lieu d'annoncer une partie arrêtée", async () => {
    // Le spec le demande mot pour mot : partieSArreteApresDepart « dit déjà
    // qu'il ne reste plus qu'une personne, c'est la bonne forme au mauvais
    // verdict ». En `abandoned`, le survivant lit « Cette partie s'est
    // arrêtée. » — l'inverse de ce que le mode promet.
    const { id } = await royaleLancee(3);
    await quitterPartie(id, INVITE);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "finished", "une royale à un survivant s'est arrêtée au lieu de finir");
  });

  it("laisse le Multijoueur s'arrêter comme avant", async () => {
    const { id } = await partieLancee();
    await quitterPartie(id, INVITE);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "abandoned");
  });

  /**
   * LE PIÈGE, à trois et pas à deux : un éliminé de royale RESTE À TABLE —
   * `abandonne` est faux, c'est toute la promesse du mode. Or `joueursActifs`
   * ne filtre que `abandonne`, donc il le compte encore parmi les restants, la
   * porte de `partieSArreteApresDepart` ne s'ouvre jamais, et la partie reste
   * `playing` alors qu'une seule personne tient debout.
   *
   * Le test au-dessus ne pouvait pas le voir : à deux, le départ laisse un
   * restant, donc la porte s'ouvre même en comptant mal.
   */
  async function royaleATrois() {
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: 3, bots: 1 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const lignes = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all();
    const bot = lignes.map((l) => l.username).find((u) => u !== HOTE && u !== INVITE)!;
    return { id, bot };
  }

  it("couronne le dernier debout même quand un éliminé reste assis", async () => {
    const { id, bot } = await royaleATrois();
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, bot)))
      .run();

    await quitterPartie(id, INVITE);

    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "finished", "une seule personne tient debout : c'est une victoire, pas une partie qui continue");
  });

  it("ne coupe pas une royale où deux personnes tiennent encore", async () => {
    // Le contre-exemple, sans quoi le test du dessus passerait aussi sur un
    // code qui arrêterait la partie à chaque départ.
    const { id } = await royaleATrois();
    await quitterPartie(id, INVITE);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "playing", "l'hôte et le bot tiennent encore : la royale continue");
  });
});

describe("une royale finie tôt ne traîne pas les questions jamais posées", () => {
  it("ramène la liste des questions à ce qui a réellement été joué", async () => {
    // `finished` sans toucher à questionIds laissait totalQuestions à dix : le
    // survivant devait cliquer à travers neuf diapositives vides, et le
    // classement les notait toutes — saignée comprise — pour finir à 0 contre 0.
    const { id, code } = await creerPartie(HOTE, { count: 10, mode: "royale", viesInitiales: 1 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const avant = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(avant.questionIds.length, 10);

    await poserUneReponse(id, avant.questionIds[0], HOTE, true);
    // L'invité se tait : une vie, donc éliminé — il ne reste qu'un debout.
    await fermerLaQuestion(id);

    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "finished");
    assert.equal(p.questionIds.length, 1, "la partie porte encore des questions qui n'ont jamais été posées");
  });

  it("la ramène aussi quand la royale finit parce que l'adversaire est parti", async () => {
    // Le tampon a élargi le trou : dix questions au départ, trente dès que la
    // marge a joué, et un départ à la septième laissait vingt-trois
    // diapositives vides au projecteur, « Question 8/30 » à l'écran et un
    // classement compté sur trente.
    const { id, code } = await creerPartie(HOTE, { count: 10, mode: "royale", viesInitiales: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);

    // Six questions jouées juste par les deux : personne ne perd de vie, et le
    // rallongement tombe au passage de la cinquième à la sixième.
    for (let tour = 0; tour < 6; tour++) {
      const enCours = await lirePartie(id);
      const qid = enCours.questionIds[enCours.currentIndex];
      await poserUneReponse(id, qid, HOTE, true);
      await poserUneReponse(id, qid, INVITE, true);
      await fermerLaQuestion(id);
    }
    const avant = await lirePartie(id);
    assert.equal(avant.currentIndex, 6, "la partie n'est pas arrivée à sa septième question");
    assert.equal(avant.questionIds.length, 30, "le tampon n'a pas rallongé la liste");

    // La septième est à l'écran quand l'adversaire ferme son onglet.
    await quitterPartie(id, INVITE);

    const p = await lirePartie(id);
    assert.equal(p.status, "finished");
    assert.equal(p.questionIds.length, 7, "la partie porte encore des questions jamais posées");
  });

  it("une partie qui continue ne perd rien, et peut s'allonger", async () => {
    const { id, questionId } = await royaleLancee(3);
    const avant = (await lirePartie(id)).questionIds;
    await poserUneReponse(id, questionId, HOTE, true);
    await poserUneReponse(id, questionId, INVITE, true);
    await fermerLaQuestion(id);
    const p = await lirePartie(id);
    // La troncature est réservée à la fin par élimination : une partie qui
    // continue ne doit rien perdre — elle a même le droit de s'allonger.
    assert.deepEqual(p.questionIds.slice(0, 3), avant, "une partie qui continue a perdu des questions");
    // fautRallonger(3, 1) tombe dès cette première charnière (3 - 1 <= MARGE_ROYALE)
    // et tire un lot plein : LOT_ROYALE (20) questions parmi les vingt-sept que
    // le pool de démonstration (trente au total) laisse encore hors partie une
    // fois les trois déjà tirées écartées. 3 + 20 = 23, pas juste « au moins 3 ».
    assert.equal(p.questionIds.length, 23, "le rallongement n'a pas ajouté un lot plein");
  });
});

describe("le départ de la question suivante", () => {
  it("attend la fin du balayage, en plus du temps de lecture", async () => {
    // Sans ça, le chrono de la question suivante part pendant que la grille
    // tourne encore : personne ne la voit, tout le monde perd une vie, et on
    // cherche le défaut dans le client.
    const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 7 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const enJeu = (await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all()).length;
    assert.equal(enJeu, 9, "la table n'a pas le monde attendu");

    await reculer(id, (await limiteDe(id)) + 1_000);
    const avant = Date.now();
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    const suivante = p.questionIds[1];
    const enonce = (await getQuestionsByIds([suivante])).get(suivante)?.question ?? "";
    assert.ok(
      p.questionStartedAt!.getTime() >= avant + dureeDuBalayage(enJeu) + lectureDe(enonce),
      `la question suivante part ${p.questionStartedAt!.getTime() - avant} ms après la clôture, il en faut au moins ${dureeDuBalayage(enJeu) + lectureDe(enonce)}`,
    );
  });

  it("ne décale rien en Multijoueur classique", async () => {
    // Huit à table : un balayage vaudrait deux secondes, que l'arrondi à la
    // seconde pleine ne peut pas absorber. À deux, les cinq cents
    // millisecondes du balayage se perdaient dans cet arrondi et le test ne
    // distinguait plus rien.
    const { id, code } = await creerPartie(HOTE, { count: 3, bots: 6 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    await reculer(id, (await limiteDe(id)) + DUEL_STAKE_GRACE_SECONDS * 1_000 + 1_000);
    await arbitrerPartie(id, HOTE);
    const apres = Date.now();

    const p = await lirePartie(id);
    const suivante = p.questionIds[1];
    const enonce = (await getQuestionsByIds([suivante])).get(suivante)?.question ?? "";
    // nextWholeSecond est monotone : le départ réel, daté d'un instant
    // antérieur à `apres`, ne peut pas dépasser celui qu'on calcule ici. Deux
    // secondes de balayage, elles, le dépasseraient.
    assert.ok(
      p.questionStartedAt!.getTime() <= nextWholeSecond(apres + lectureDe(enonce)).getTime(),
      "le classique a gagné une attente qui n'est pas la sienne",
    );
  });
});

describe("l'appartenance à une partie", () => {
  it("rend la ligne du joueur, avec ses vies et son départ", async () => {
    const { id } = await royaleLancee(2);
    const ligne = await membreDe(db, id, INVITE);
    assert.equal(ligne?.username, INVITE);
    assert.equal(ligne?.vies, 2, "la ligne ne porte pas les vies, dont repondreMulti a besoin");
    assert.equal(ligne?.abandonne, false);
  });

  it("ne rend rien pour qui n'est pas de la salle", async () => {
    const { id } = await royaleLancee(2);
    assert.equal(await membreDe(db, id, "demo:Inconnu|zzz999"), null);
  });
});

describe("une réponse arrivée après l'échéance", () => {
  it("est refusée, et cette vie-là est perdue", async () => {
    // Ce test ne va pas au rouge par retrait d'un correctif : il n'y en a pas,
    // le comportement existe déjà. Il rougit pourtant sous mutation — retirer
    // le refus de repondreMulti sur une question close fait échouer sa
    // première assertion. Il est là parce que la royale en change le PRIX —
    // le silence et l'erreur coûtent la même chose, donc une réponse perdue
    // en route coûte une vie.
    //
    // Le client est en retard de la latence descendante : il ancre l'écoulé
    // servi sur son Date.now() à la réception, donc il croit toujours avoir
    // un peu plus de temps qu'il n'en reste. Le cas est courant, pas
    // marginal. Le serveur n'en rattrape que cent millisecondes
    // (TOLERANCE_D_ARRIVEE_MS) : une marge plus large chevaucherait la
    // fenêtre d'arbitrage, et la réponse arriverait après le décompte — le
    // joueur se verrait répondre juste ET perdre une vie. Le reste, c'est
    // l'écran qui le couvre, en fermant les propositions un souffle avant
    // l'heure.
    const { id, questionId } = await royaleLancee(3);
    await reculer(id, (await limiteDe(id)) + 500);

    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    assert.equal(await reponseDe(id, HOTE), undefined, "une réponse en retard a été écrite");

    await arbitrerPartie(id, HOTE);
    assert.equal((await viesDe(id)).get(HOTE), 2, "le retard n'a pas coûté sa vie — ou en a coûté deux");
  });
});

describe("une réponse arrivée pendant la saignée, en classique", () => {
  it("est reçue : le chrono ouvre la saignée, il ne ferme pas la question", async () => {
    // Le pendant classique du cas au-dessus, et la règle inverse : sans vie à
    // perdre, le retard se paie en points, et l'écran invite à répondre
    // encore. La porte fermée au chrono laissait la table entière attendre la
    // grâce pour une réponse que le serveur avait jetée.
    const { id, questionId } = await partieLancee();
    await reculer(id, (await limiteDe(id)) + 5_000);

    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    assert.ok(await reponseDe(id, HOTE), "la réponse donnée pendant la saignée s'est perdue");
  });

  it("est refusée une fois la grâce passée", async () => {
    const { id, questionId } = await partieLancee();
    await reculerAuDelaDuChrono(id);

    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    assert.equal(await reponseDe(id, HOTE), undefined);
  });
});

describe("une réponse posée avant le départ de la question", () => {
  it("est refusée en royale, où l'énoncé voyage bien avant d'être montré", async () => {
    // Un départ dans le futur est l'état ORDINAIRE d'une question de royale :
    // il réserve le balayage de la grille — jusqu'à quatre secondes à
    // cinquante depuis la borne — puis la lecture de l'énoncé, et la charge de résolution met
    // cet énoncé entre les mains des cinquante clients dès le début de cette
    // fenêtre. Sans garde, une requête forgée répond juste à une question que
    // personne ne voit encore, avec un temps de zéro, et dans ce mode l'enjeu
    // est une vie.
    const { id, questionId } = await royaleLancee(3);
    await reculer(id, -5_000);

    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    assert.equal(await reponseDe(id, HOTE), undefined, "une réponse posée avant l'affichage a été écrite");

    // La même garde sur la certitude. La royale n'en mise pas — c'est bien
    // pourquoi ses questions ferment au chrono — mais l'adresse existe et
    // s'appelle à la main, et une certitude datée d'avant l'affichage est le
    // même mensonge sur le temps.
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: INVITE, questionId, correct: true, choice: "x", answeredAtMs: 500, confidence: null })
      .run();
    await miserMulti(id, INVITE, questionId, "high");
    assert.equal((await reponseDe(id, INVITE))?.confidence, null, "une certitude posée avant l'affichage a été écrite");
  });

  it("est refusée aussi en Multijoueur classique, où les propositions n'apparaissent qu'à zéro", async () => {
    // Ce test gardait l'inverse : un clic pendant le « 3, 2, 1 » passait pour
    // une réponse très rapide, parce que les propositions étaient à l'écran
    // pendant le décompte. Elles n'y sont plus depuis le temps de lecture
    // (lib/duel/lecture.ts) : une réponse datée d'avant zéro ne peut venir
    // que d'une requête forgée, qui gagnait le point de vitesse à chaque
    // question (audit du 1er décembre 2026).
    const { id, questionId } = await partieLancee();
    await reculer(id, -5_000);

    await repondreMulti(id, HOTE, questionId, await unChoix(questionId));
    assert.equal(await reponseDe(id, HOTE), undefined, "un clic d'avant l'affichage a été écrit au classique");
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: HOTE, questionId, correct: true, choice: "x", answeredAtMs: 500, confidence: null })
      .run();
    await miserMulti(id, HOTE, questionId, "high");
    assert.equal((await reponseDe(id, HOTE))?.confidence, null, "une certitude d'avant l'affichage a été écrite au classique");
  });

  it("refuse au classique une certitude posée après la grâce, question close", async () => {
    const { id, questionId } = await partieLancee();
    const question = (await getQuestionsByIds([questionId])).get(questionId)!;
    const p = await lirePartie(id);
    await db
      .insert(partieReponse)
      .values({ partieId: id, username: HOTE, questionId, correct: true, choice: "x", answeredAtMs: 500, confidence: null })
      .run();
    await reculer(id, questionTimerSeconds(question, p) * 1000 + DUEL_STAKE_GRACE_SECONDS * 1000 + 2_000);
    await miserMulti(id, HOTE, questionId, "high");
    assert.equal((await reponseDe(id, HOTE))?.confidence, null, "une certitude posée question close a été écrite");
  });
});

/** La coupure simulée, où qu'elle soit dans la chaîne des causes : drizzle enveloppe l'erreur de SQLite. */
function estLaCoupure(erreur: unknown): boolean {
  for (let e: unknown = erreur; e instanceof Error; e = e.cause) if (/coupure simulée/.test(e.message)) return true;
  return false;
}

describe("creerPartie — la salle et son effectif d'un seul tenant", () => {
  it("n'écrit pas la salle si son effectif ne s'écrit pas", async () => {
    // Une coupure simulée entre les deux écritures : la base refuse l'effectif
    // de cet hôte-là. En deux écritures, la salle restait, sans personne
    // dedans — et « Rejoindre » sans code la proposait ensuite.
    const hote = "demo:Coupure|ccc333";
    await db.run(
      sql.raw(
        `CREATE TRIGGER coupure_salle BEFORE INSERT ON partie_joueur WHEN NEW.username = '${hote}' BEGIN SELECT RAISE(ABORT, 'coupure simulée'); END`,
      ),
    );
    try {
      await assert.rejects(creerPartie(hote, { count: 3 }), estLaCoupure);
    } finally {
      await db.run(sql.raw("DROP TRIGGER coupure_salle"));
    }
    assert.deepEqual(await db.select().from(partie).where(eq(partie.hostUsername, hote)).all(), [], "une salle sans hôte est restée");
  });
});

/**
 * Les tables lues pendant `faire`, une entrée par lecture.
 *
 * Le client de libsql est celui qu'utilise le code : `db` est la connexion de
 * getDuelDb(), mise en cache par adresse. On compte donc ses vrais allers-retours.
 */
async function tablesLues(faire: () => Promise<unknown>): Promise<string[]> {
  const client = (db as unknown as { $client: { execute: (...args: unknown[]) => Promise<unknown> } }).$client;
  const execute = client.execute;
  const lues: string[] = [];
  client.execute = (...args: unknown[]) => {
    const instruction = args[0] as string | { sql?: string };
    const texte = typeof instruction === "string" ? instruction : (instruction.sql ?? "");
    const table = /^select [\s\S]*? from "(\w+)"/.exec(texte)?.[1];
    if (table) lues.push(table);
    return execute.apply(client, args);
  };
  try {
    await faire();
  } finally {
    client.execute = execute;
  }
  return lues;
}

describe("le relevé d'une partie", () => {
  it("lit la partie et ses joueurs une fois, pour qui ne fait que regarder", async () => {
    // Chaque seconde et chez chaque joueur. L'appartenance, l'arbitre et la
    // lecture de l'état relisaient chacun la partie et ses joueurs : sept
    // allers-retours en série, dont quatre relisaient ce qu'on venait de lire.
    const { id } = await partieLancee();
    const lues = await tablesLues(() => etatDePartiePourLecteur(id, INVITE));
    const fois = (table: string) => lues.filter((t) => t === table).length;
    assert.equal(fois("partie"), 1, `lectures : ${lues.join(", ")}`);
    assert.equal(fois("partie_joueur"), 1, `lectures : ${lues.join(", ")}`);
    assert.equal(fois("partie_reponse"), 1, `lectures : ${lues.join(", ")}`);
  });

  it("relit après l'arbitre, quand il a écrit", async () => {
    // L'hôte arbitre : une question expirée se ferme sous ses yeux, et ce
    // qu'il lit ensuite doit être la question suivante, pas celle d'avant.
    const { id } = await partieLancee();
    await db
      .update(partie)
      .set({ questionStartedAt: new Date(Date.now() - 600_000) })
      .where(eq(partie.id, id))
      .run();
    const lu = await etatDePartiePourLecteur(id, HOTE);
    assert.equal(lu.quoi, "etat");
    if (lu.quoi === "etat") assert.equal(lu.etat.currentIndex, 1, "l'état lu est celui d'avant l'arbitrage");
  });
});

/**
 * L'hôte retouche les réglages au salon (14 octobre 2026) : changer d'avis
 * demandait de fermer le salon et d'en recréer un sous un autre code.
 */
describe("modifierReglagesPartie — les réglages retouchés au salon", () => {
  it("change le nombre de questions et le temps, en tirant à nouveau", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, timerSeconds: 15 });
    await modifierReglagesPartie(id, HOTE, { count: 5, timerSeconds: 20 });
    const p = await lirePartie(id);
    assert.equal(p.questionIds.length, 5);
    assert.equal(p.timerSeconds, 20);
  });

  it("borne ce qu'on lui envoie, comme la création", async () => {
    const { id } = await creerPartie(HOTE, { count: 3 });
    await modifierReglagesPartie(id, HOTE, { count: 9999, timerSeconds: 0 });
    const p = await lirePartie(id);
    assert.equal(p.questionIds.length <= BORNES.questions.max, true);
    assert.equal(p.timerSeconds, BORNES.chrono.min);
  });

  it("n'écoute que l'hôte", async () => {
    const { id, code } = await creerPartie(HOTE, { count: 3, timerSeconds: 15 });
    await rejoindrePartie(code, INVITE);
    await modifierReglagesPartie(id, INVITE, { timerSeconds: 30 });
    assert.equal((await lirePartie(id)).timerSeconds, 15);
  });

  it("ne touche plus à une partie lancée", async () => {
    const { id } = await partieLancee();
    const avant = await lirePartie(id);
    await modifierReglagesPartie(id, HOTE, { count: 5, timerSeconds: 30 });
    const apres = await lirePartie(id);
    assert.deepEqual(apres.questionIds, avant.questionIds);
    assert.equal(apres.timerSeconds, avant.timerSeconds);
  });

  it("en royale, redistribue les vies à toute la table — et ne touche pas aux questions", async () => {
    const { id } = await creerPartie(HOTE, { count: 3, mode: "royale", bots: 2, viesInitiales: 3 });
    const avant = await lirePartie(id);
    await modifierReglagesPartie(id, HOTE, { viesInitiales: 5, count: 10 });
    const apres = await lirePartie(id);
    assert.equal(apres.viesInitiales, 5);
    assert.deepEqual(apres.questionIds, avant.questionIds);
    const vies = (await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, id)).all()).map((j) => j.vies);
    assert.deepEqual(vies, [5, 5, 5]);
  });
});
