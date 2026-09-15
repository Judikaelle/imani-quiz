import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession } from "@/lib/db/schema";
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
