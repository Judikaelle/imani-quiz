import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { getDuelBilan } from "@/lib/duel/bilan";
import { getDuelCalibration, listDuelHistory, listDuelMistakes } from "@/lib/duel/history";
import { getJeuStats } from "@/lib/debug/stats";
import { seedThemes, useTestDb } from "@/lib/test-support/db";

/**
 * Les duels fabriqués par le mode debug ne se mêlent pas aux vrais.
 *
 * « Ouvrir le reveal », « Ouvrir le récapitulatif » et « Jouer cette
 * question » créaient de vrais duels contre le bot, marqués `debug` — c'est
 * ce qui rendait leur projecteur fidèle. Mais chaque clic ajoutait une ligne
 * à « Mes parties », une victoire ou une défaite au bilan, de fausses erreurs
 * à rejouer.
 *
 * Ces outils sont partis avec le duel, le 4 octobre 2026 ; leurs parties sont
 * restées en base, et n'y ont pas plus leur place qu'avant. Une question
 * jouée depuis le debug passe maintenant par l'Entraînement — voir
 * lib/solo/seance-de-debug.test.ts.
 */
const MOI = "pierre";
const THEME = "cg-cailloux";
const ids = Array.from({ length: 10 }, (_, i) => `${THEME}-q${i}`);

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Cailloux", questions: 10 }]);
});
after(() => cleanup());

/** Un duel fabriqué, fini, où je me trompe avec certitude sur tout — tel qu'il est resté en base. */
let n = 0;
async function partieFabriquee() {
  n++;
  const id = `duel-de-debug-${n}`;
  await db
    .insert(duelSession)
    .values({ id, code: `DBG${n}`, hostUsername: MOI, guestUsername: "bot", questionIds: ids.slice(0, 5), status: "finished", theme: THEME, debug: true })
    .run();
  await db
    .insert(duelAnswer)
    .values(
      ids.slice(0, 5).flatMap((questionId) => [
        { duelSessionId: id, username: MOI, questionId, correct: false, choice: "B", answeredAtMs: 3_000, stakedAtMs: 3_500, confidence: "certain" as const },
        { duelSessionId: id, username: "bot", questionId, correct: true, choice: "A", answeredAtMs: 2_000, stakedAtMs: 2_500, confidence: "high" as const },
      ]),
    )
    .run();
  return id;
}

describe("un duel fabriqué par le debug", () => {
  it("ne figure ni dans l'historique ni dans le bilan", async () => {
    const id = await partieFabriquee();
    assert.ok(!(await listDuelHistory(MOI)).some((h) => h.id === id));
    assert.equal((await getDuelBilan(MOI)).questions, 0);
  });

  it("ne laisse ni erreurs à rejouer, ni point de calibration", async () => {
    await partieFabriquee();
    assert.deepEqual(await listDuelMistakes(MOI), []);
    assert.deepEqual(
      (await getDuelCalibration(MOI)).reduce((total, b) => total + b.total, 0),
      0,
      "la calibration a compté des annonces fabriquées",
    );
  });

  it("ne compte pas dans « Ce que tu retiens »", async () => {
    // Le panneau de l'Entraînement lisait duel_answer sans la jointure sur la
    // partie : chaque essai au debug y faisait des questions « vues », et des
    // erreurs fabriquées y « résistaient » — celles-là mêmes que « Mes
    // erreurs » écarte. Ce sont des essais, pas des souvenirs.
    await partieFabriquee();
    const { lireRetenues, RETENUES_VIDES } = await import("@/lib/solo/retenues");
    assert.deepEqual(await lireRetenues(MOI), RETENUES_VIDES);
  });

  it("ne compte pas dans les chiffres du Corpus", async () => {
    const avant = await getJeuStats();
    await partieFabriquee();
    const apres = await getJeuStats();
    assert.equal(apres.duels, avant.duels);
    assert.equal(apres.reponses, avant.reponses);
  });
});
