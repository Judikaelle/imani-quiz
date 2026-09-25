import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { arbitrerPartie } from "./jeu";
import { creerPartie, lancerPartie, rejoindrePartie } from "./salle";

const HOTE = "pierre";
const INVITE = "tony";
let db: DrizzleDb;
let cleanup: () => void;

before(async () => {
  ({ db, cleanup } = await useTestDb());
  // Deux thèmes : l'un a de quoi rallonger, l'autre est exactement épuisé par
  // la partie qu'on y joue.
  await seedThemes([
    { slug: "cg-large", name: "Large", questions: 8 },
    { slug: "cg-juste", name: "Juste", questions: 6 },
  ]);
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;

/** Une royale à deux sur un thème semé, posée sur sa dernière question, chrono passé. */
async function royaleAuBout(theme: string, count: number) {
  const { id, code } = await creerPartie(HOTE, { count, theme, mode: "royale", viesInitiales: 3 });
  await rejoindrePartie(code, INVITE);
  await lancerPartie(id, HOTE);
  const p = await lirePartie(id);
  const qid = p.questionIds[count - 1];
  const limiteSecondes = questionTimerSeconds((await getQuestionsByIds([qid])).get(qid) ?? null, p.timerSeconds);
  // questionCloseMulti n'attend pas seulement le chrono de la question : sans
  // réponse ni certitude engagée, elle exige aussi la grâce de l'annonce
  // (DUEL_STAKE_GRACE_SECONDS) avant de considérer la question close — reculer
  // d'une seconde de plus que le seul chrono laissait la question ouverte, et
  // arbitrerPartie ne posait donc jamais son UPDATE.
  const recul = (limiteSecondes + DUEL_STAKE_GRACE_SECONDS + 1) * 1_000;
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
