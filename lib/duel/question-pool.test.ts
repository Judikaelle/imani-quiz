import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession, partie } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { pickDuelQuestions } from "./question-pool";

let db: DrizzleDb;
let cleanup: () => void;

/** Dix questions, c'est le plus petit pool où la fenêtre de non-répétition a un choix à faire. */
const THEME = "cg-cailloux";

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Cailloux", questions: 10 }]);
});

after(() => cleanup());

const idsDuTheme = Array.from({ length: 10 }, (_, i) => `${THEME}-q${i}`);

async function poserDuel(hostUsername: string, questionIds: string[], createdAt: Date) {
  await db
    .insert(duelSession)
    .values({ code: `c${Math.random().toString(36).slice(2, 8)}`, hostUsername, questionIds, createdAt })
    .run();
}

describe("la fenêtre de non-répétition", () => {
  it("ne se laisse pas vider par des parties de démonstration", async () => {
    // Les comptes de démo tirent dans leur propre pool (lib/duel/demo-questions.ts) :
    // leurs identifiants ne peuvent croiser aucune question réelle. Ils
    // occupaient pourtant les cinq places de la fenêtre, si bien que cinq
    // parties de démo d'affilée rendaient au tirage suivant les questions de
    // la partie d'avant.
    await poserDuel("pierre", idsDuTheme.slice(0, 5), new Date(1_000));
    for (let i = 0; i < 5; i++) {
      await poserDuel(`demo:Léa|${i}`, ["demo-1", "demo-2", "demo-3"], new Date(2_000 + i));
    }

    // Le tirage est aléatoire : on le rejoue, faute de quoi il pourrait
    // tomber juste par chance une fois sur deux cent cinquante.
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME);
      assert.deepEqual(
        [...tire].sort(),
        idsDuTheme.slice(5),
        `essai ${essai} : le tirage a repris des questions de la partie précédente`,
      );
    }
  });
});

/** Une partie à plusieurs déjà jouée — même table de questions, autre moteur. */
async function poserPartie(hostUsername: string, questionIds: string[], createdAt: Date) {
  await db
    .insert(partie)
    .values({ code: `p${Math.random().toString(36).slice(2, 8)}`, hostUsername, questionIds, createdAt })
    .run();
}

describe("la fenêtre de non-répétition, à plusieurs aussi", () => {
  it("compte les parties à plusieurs : on ne retombe pas sur les questions de la dernière, quel que soit le mode", async () => {
    // La moitié du thème vient d'être jouée à plusieurs, l'autre en duel
    // avant elle : le tirage doit éviter la plus récente.
    await poserPartie("tony", idsDuTheme.slice(5), new Date(10_000));
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME);
      assert.deepEqual([...tire].sort(), idsDuTheme.slice(0, 5), `essai ${essai} : la partie à plusieurs a été ignorée`);
    }
  });

  it("exclut d'abord ce qu'on lui demande d'exclure — les manches précédentes du même Playoffs", async () => {
    // Le dernier duel a joué la moitié basse : la fenêtre, seule, tirerait la
    // moitié haute. Mais les manches précédentes du match ont joué cette
    // moitié haute. Le match l'emporte : une question revue d'une manche à
    // l'autre se remarque bien plus qu'entre deux soirées.
    await poserDuel("pierre", idsDuTheme.slice(0, 5), new Date(20_000));
    for (let essai = 0; essai < 20; essai++) {
      const tire = await pickDuelQuestions(5, "qcm", THEME, idsDuTheme.slice(5));
      assert.deepEqual([...tire].sort(), idsDuTheme.slice(0, 5), `essai ${essai} : une question d'une manche précédente est revenue`);
    }
  });
});
