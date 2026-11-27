import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds, type ReglageDuChrono } from "@/lib/duel/scoring";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { arbitrerPartie } from "./jeu";
import { creerPartie, lancerPartie, rejoindrePartie } from "./salle";

const HOTE = "pierre";
const INVITE = "tony";
let db: DrizzleDb;
let cleanup: () => void;

/**
 * Une proposition délibérément longue — 181 caractères.
 *
 * Elle étirait le chrono : l'ancien `questionTimerSeconds` comptait l'énoncé
 * ET les propositions, laissait quatre-vingt-dix caractères gratuits puis
 * ajoutait une seconde par quinze — 23 s là où la base en donne 15. Le chrono
 * ne s'étire plus ; elle reste, pour que le test du chrono réglé mordrait si
 * l'étirement revenait.
 */
const PROPOSITION_LONGUE =
  "Une proposition délibérément longue, écrite pour que le chrono de cette question s’allonge : questionTimerSeconds compte les caractères des propositions autant que ceux de l’énoncé.";

before(async () => {
  ({ db, cleanup } = await useTestDb());
  // Trois thèmes : le premier a de quoi rallonger, le deuxième est exactement
  // épuisé par la partie qu'on y joue, le troisième porte des questions
  // assez longues pour que leur chrono s'étire.
  await seedThemes([
    { slug: "cg-large", name: "Large", questions: 8 },
    { slug: "cg-juste", name: "Juste", questions: 6 },
    { slug: "cg-longue", name: "Longue", questions: 6, answer: PROPOSITION_LONGUE },
  ]);
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;

/**
 * Le chrono EFFECTIF d'une question, en millisecondes.
 *
 * Pas `timerSeconds` : `questionTimerSeconds` l'allonge sur les questions
 * longues, et c'est cette valeur-là — la seule — qu'`arbitrerPartie` compare
 * à l'écoulé.
 */
async function limiteDe(qid: string, partie: ReglageDuChrono) {
  return questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, partie) * 1_000;
}

/** Recule le départ de la question en cours de `ms`, sans arbitrer. */
async function reculer(partieId: string, ms: number) {
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - ms) })
    .where(eq(partie.id, partieId))
    .run();
}

/** Une royale à deux sur un thème semé, posée sur sa dernière question, chrono passé. */
async function royaleAuBout(theme: string, count: number) {
  const { id, code } = await creerPartie(HOTE, { count, theme, mode: "royale", viesInitiales: 3 });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  const p = await lirePartie(id);
  // Le chrono effectif de la question visée, pas celui de la base : un recul
  // calculé sur `timerSeconds` laisserait une question longue ouverte, et
  // arbitrerPartie ne poserait jamais son UPDATE. Une royale ferme à ce
  // chrono et à rien d'autre — questionCloseRoyale n'exige pas la grâce de
  // l'annonce, que questionCloseMulti réclamait encore ici.
  const recul = (await limiteDe(p.questionIds[count - 1], p)) + 1_000;
  await db
    .update(partie)
    .set({ currentIndex: count - 1, questionStartedAt: new Date(Date.now() - recul) })
    .where(eq(partie.id, id))
    .run();
  return { id, avant: p.questionIds };
}

describe("le tampon de questions", () => {
  it("va chercher un lot plutôt que de s'arrêter au bout de la liste", async () => {
    // Huit questions au thème, six tirées : arrivé au bout, il en reste deux
    // à poser. Sans rallongement la partie s'arrêtait là — à la question six
    // d'un mode qui se dit illimité.
    const { id, avant } = await royaleAuBout("cg-large", 6);
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    assert.equal(p.status, "playing", "la partie s'est arrêtée alors qu'il restait des questions");
    assert.equal(p.questionIds.length, 8, "le lot n'a pas été ajouté");
    assert.deepEqual(p.questionIds.slice(0, 6), avant, "le rallongement a réécrit ce qui était déjà posé");
    assert.equal(new Set(p.questionIds).size, 8, "le lot a reposé une question déjà tirée");
  });

  it("s'arrête quand il n'y a vraiment plus rien à poser", async () => {
    // Six questions au thème, six tirées : le lot revient vide, et c'est un
    // résultat. Cette moitié-là ne pouvait pas échouer avant le rallongement
    // — elle est là pour borner la précédente, pas pour la doubler. C'est
    // aussi le chemin NORMAL des parcours : e2e-contenu.db n'a que
    // vingt-quatre questions quand une royale de bots en consomme une
    // trentaine.
    const { id } = await royaleAuBout("cg-juste", 6);
    await arbitrerPartie(id, HOTE);

    const p = await lirePartie(id);
    assert.equal(p.status, "finished");
    assert.equal(p.questionIds.length, 6, "le vivier à sec a quand même rallongé la liste");
  });
});

describe("le chrono d'une royale est celui qu'on a réglé, même sur une question longue", () => {
  it("garde à une royale d'avant son chrono étiré, jusqu'au bout", async () => {
    // Toutes les parties présentes au déploiement ont `chrono_version` à NULL.
    // Une royale en cours ce jour-là doit fermer ses questions longues à
    // l'heure qu'elle a toujours eue — pas au chrono réglé, plus court, que
    // l'arbitre appliquerait s'il oubliait la version de la partie.
    const { id, code } = await creerPartie(HOTE, { count: 3, theme: "cg-longue", mode: "royale", viesInitiales: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    await db.update(partie).set({ chronoVersion: null }).where(eq(partie.id, id)).run();
    const p = await lirePartie(id);
    const regle = p.timerSeconds * 1_000;
    const limite = await limiteDe(p.questionIds[p.currentIndex], p);
    assert.ok(limite > regle + 1_000, `la question n'est pas assez longue pour que ce test morde (${limite} ms)`);

    // Une seconde après le chrono réglé : une partie d'avant tient encore.
    const recule = Date.now();
    await reculer(id, regle + 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 0, "une royale d'avant a été fermée au chrono réglé");

    // Et qui demande sa charnière entre-temps s'entend dire de revenir à la
    // fin de CE chrono-là, pas tout de suite : la route de royale lit elle
    // aussi la version de la partie.
    const { lireResolution } = await import("./resolution");
    const lu = await lireResolution(id, INVITE, 0);
    // Le temps a couru depuis le recul : l'arbitre et la lecture prennent
    // chacun leur part, et sous la charge de la suite entière, ce sont des
    // centaines de millisecondes — 563 le 27 novembre 2026, qui ont fait
    // refuser une poussée. On les retranche de l'attendu. Ce que le test
    // garde tient toujours : un retour au chrono réglé dirait « tout de suite ».
    const ecoule = Date.now() - recule;
    if (lu.quoi !== "pas-encore") return assert.fail(`attendu « pas encore », reçu ${lu.quoi}`);
    assert.ok(
      lu.dansMs >= limite - (regle + 1_000) - ecoule,
      `revenir dans ${lu.dansMs} ms, avant la fin du chrono étiré (dans ${limite - (regle + 1_000) - ecoule} ms)`,
    );

    // Passé son chrono étiré, elle tourne.
    await reculer(id, limite + 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 1, "une royale d'avant ne s'est pas fermée à son chrono");
  });

  it("ferme une question longue au chrono réglé, et pas avant", async () => {
    // Le chrono s'étirait sur les questions longues — jusqu'à deux fois et
    // demie la base —, et `arbitrerPartie` fermait donc une question longue
    // bien après l'heure réglée : 10 s affichées au salon, 25 s en jeu. Le
    // thème semé ici porte des propositions assez longues pour que
    // l'étirement, s'il revenait, repousse la fermeture au-delà du chrono
    // réglé : c'est ce qui fait mordre ce test.
    const { id, code } = await creerPartie(HOTE, { count: 3, theme: "cg-longue", mode: "royale", viesInitiales: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const p = await lirePartie(id);
    const regle = p.timerSeconds * 1_000;
    assert.equal(await limiteDe(p.questionIds[p.currentIndex], p), regle);

    // Juste avant le chrono réglé : la question tient.
    await reculer(id, regle - 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 0, "la question s'est fermée avant son chrono");

    // Une seconde après : elle a tourné — et pas des secondes plus tard.
    await reculer(id, regle + 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 1, "la question longue ne s'est pas fermée au chrono réglé");
  });
});

