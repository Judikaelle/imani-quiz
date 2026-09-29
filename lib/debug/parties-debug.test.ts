import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { getDuelBilan } from "@/lib/duel/bilan";
import { createDuelSurQuestions, creerDuelTermine } from "@/lib/duel/creation";
import { getDuelCalibration, listDuelHistory, listDuelMistakes } from "@/lib/duel/history";
import { pickDuelQuestions } from "@/lib/duel/question-pool";
import { getJeuStats } from "@/lib/debug/stats";
import { seedThemes, useTestDb } from "@/lib/test-support/db";

/**
 * Les parties fabriquées par le mode debug ne se mêlent pas aux vraies.
 *
 * « Ouvrir le reveal », « Ouvrir le récapitulatif » et « Jouer cette
 * question » créent de vrais duels contre le bot — c'est ce qui rend leur
 * projecteur fidèle. Mais chaque clic ajoutait une ligne à « Mes parties »,
 * une victoire ou une défaite au bilan, de fausses erreurs à rejouer, et
 * occupait une place de la fenêtre de non-répétition.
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

const faux = { juste: false, confiance: "certain" as const, ms: 3_000 };
const juste = { juste: true, confiance: "high" as const, ms: 2_000 };

/** Une partie fabriquée, finie, où je me trompe avec certitude sur tout. */
async function partieFabriquee() {
  const { id } = await creerDuelTermine(
    MOI,
    ids.slice(0, 5).map((questionId) => ({ questionId, moi: faux, lui: juste })),
  );
  return id;
}

describe("une partie fabriquée par le debug", () => {
  it("est marquée comme telle, comme une question jouée seule depuis le corpus", async () => {
    const fabriquee = await partieFabriquee();
    const { id: jouee } = await createDuelSurQuestions(MOI, [ids[0]]);
    for (const id of [fabriquee, jouee]) {
      const s = (await db.select().from(duelSession).where(eq(duelSession.id, id)).get())!;
      assert.equal(s.debug, true);
    }
  });

  it("ne figure ni dans l'historique ni dans le bilan — sauf la liste du Système, qui les montre", async () => {
    const id = await partieFabriquee();
    assert.ok(!(await listDuelHistory(MOI)).some((h) => h.id === id));
    assert.ok((await listDuelHistory(MOI, { avecDebug: true })).some((h) => h.id === id));
    assert.equal((await getDuelBilan(MOI)).questions, 0);
  });

  it("ne laisse ni erreurs à rejouer, ni point de calibration", async () => {
    await partieFabriquee();
    assert.deepEqual(await listDuelMistakes(MOI), []);
    assert.deepEqual(
      (await getDuelCalibration(MOI)).reduce((n, b) => n + b.total, 0),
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

  it("n'occupe pas la fenêtre de non-répétition", async () => {
    await partieFabriquee();
    // Une partie fabriquée a pris la moitié basse du thème : un vrai tirage
    // doit pouvoir y retomber — sans quoi deux essais au Banc suffisent à
    // appauvrir la soirée suivante.
    const vus = new Set<string>();
    for (let i = 0; i < 30; i++) for (const q of await pickDuelQuestions(5, "qcm", THEME)) vus.add(q);
    assert.ok(ids.slice(0, 5).some((q) => vus.has(q)), "le tirage évite des questions qu'aucune vraie partie n'a jouées");
  });

  it("ne compte pas dans les chiffres du Corpus", async () => {
    const avant = await getJeuStats();
    await partieFabriquee();
    const apres = await getJeuStats();
    assert.equal(apres.duels, avant.duels);
    assert.equal(apres.reponses, avant.reponses);
  });
});

describe("« même erreur » ou « erreurs différentes », dans une partie fabriquée", () => {
  const choixDe = async (id: string, username: string) =>
    (await db.select().from(duelAnswer).where(and(eq(duelAnswer.duelSessionId, id), eq(duelAnswer.username, username))).get())!
      .choice;

  it("deux erreurs différentes donnent deux choix différents — le sticker « chacun de son côté »", async () => {
    // Le réglage arrivait au serveur et s'y perdait : les deux joueurs
    // recevaient toujours la même mauvaise réponse.
    const { id } = await creerDuelTermine(MOI, [{ questionId: ids[0], moi: faux, lui: faux, memeErreur: false }]);
    assert.notEqual(await choixDe(id, MOI), await choixDe(id, "bot"));
  });

  it("la même erreur donne le même choix", async () => {
    const { id } = await creerDuelTermine(MOI, [{ questionId: ids[0], moi: faux, lui: faux, memeErreur: true }]);
    assert.equal(await choixDe(id, MOI), await choixDe(id, "bot"));
  });
});
