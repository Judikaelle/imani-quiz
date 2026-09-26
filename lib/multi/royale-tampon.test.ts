import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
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
 * C'est elle qui étire le chrono : `questionTimerSeconds` compte l'énoncé ET
 * les propositions, laisse quatre-vingt-dix caractères gratuits puis ajoute
 * une seconde par quinze, jusqu'à deux fois et demie le chrono de base. Avec
 * l'énoncé semé (21 caractères) et les trois autres propositions, la question
 * pèse 205 caractères : huit secondes de lecture, donc 23 s là où la base en
 * donne 15. Le compte exact importe peu ; ce qui compte est que l'étirement
 * soit franc, et le test le vérifie avant de s'en servir.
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
async function limiteDe(qid: string, baseSecondes: number) {
  return questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, baseSecondes) * 1_000;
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
  const recul = (await limiteDe(p.questionIds[count - 1], p.timerSeconds)) + 1_000;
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

describe("le chrono d'une royale est celui de la question, étirement compris", () => {
  it("ne ferme pas une question longue au chrono de base", async () => {
    // `questionCloseRoyale` ne reçoit qu'un écoulé et une limite : c'est
    // l'appelant — arbitrerPartie — qui doit lui passer le chrono ÉTIRÉ. Rien
    // ne le gardait : remplacer `questionTimerSeconds(question, p.timerSeconds)`
    // par `p.timerSeconds` laissait toute la suite verte, et une question
    // longue de royale se fermait jusqu'à huit secondes avant son heure —
    // vingt-trois au plafond de l'étirement.
    const { id, code } = await creerPartie(HOTE, { count: 3, theme: "cg-longue", mode: "royale", viesInitiales: 3 });
    await rejoindrePartie(code, INVITE);
    await lancerPartie(id, HOTE);
    const p = await lirePartie(id);
    const base = p.timerSeconds * 1_000;
    const limite = await limiteDe(p.questionIds[p.currentIndex], p.timerSeconds);

    // La garde du test lui-même : sur une question qui ne s'étirerait pas, le
    // recul ci-dessous dépasserait la limite, la question se fermerait pour la
    // bonne raison, et l'assertion suivante ne garderait plus rien.
    assert.ok(limite > base + 1_000, `la question ne s'étire pas — chrono effectif ${limite} ms pour une base de ${base} ms`);

    // Au-delà du chrono de base, en deçà du chrono étiré.
    await reculer(id, base + 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 0, "la question s'est fermée au chrono de base, pas au chrono étiré");

    // Et elle se ferme bien à son heure : sans cette moitié, un test qui ne
    // ferme jamais rien passerait aussi.
    await reculer(id, limite + 1_000);
    await arbitrerPartie(id, HOTE);
    assert.equal((await lirePartie(id)).currentIndex, 1, "la question n'a pas tourné à son chrono étiré");
  });
});
