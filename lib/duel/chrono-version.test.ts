import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq, sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelSession, partie, soloSession } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { CHRONO_ACTUEL } from "./chrono";

/**
 * La version du chrono, posée sur chaque partie — et seulement sur les nouvelles.
 *
 * Aucun score n'est enregistré : l'historique, le bilan et les Playoffs
 * rejouent le barème à la lecture, avec le chrono de la partie. Quand le
 * chrono a cessé de s'étirer sur les questions longues, le changer pour
 * toutes aurait réécrit les scores de toutes les parties déjà jouées. Chaque
 * partie porte donc sa version (`questionTimerSeconds`, lib/duel/scoring.ts),
 * et ces deux tests tiennent les deux moitiés de la promesse.
 */
const JOUEUR = "demo:Lea|aaa111";
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

describe("la version du chrono de chaque partie", () => {
  it("est posée sur toute partie créée aujourd'hui, dans les trois modes", async () => {
    const { creerSeance } = await import("@/lib/solo/queries");
    const { createDuel } = await import("./creation");
    const { creerPartie } = await import("@/lib/multi/salle");

    const seance = await creerSeance(JOUEUR, { count: 3, theme: null });
    const duel = await createDuel(JOUEUR);
    const salle = await creerPartie(JOUEUR);

    const versionDe = {
      seance: (await db.select().from(soloSession).where(eq(soloSession.id, seance.id)).get())?.chronoVersion,
      duel: (await db.select().from(duelSession).where(eq(duelSession.id, duel.id)).get())?.chronoVersion,
      partie: (await db.select().from(partie).where(eq(partie.id, salle.id)).get())?.chronoVersion,
    };
    assert.deepEqual(versionDe, { seance: CHRONO_ACTUEL, duel: CHRONO_ACTUEL, partie: CHRONO_ACTUEL });
  });

  it("reste nulle sur les parties d'avant : la base ne l'écrit pas d'elle-même", async () => {
    // Une ligne écrite sans la colonne, comme toutes celles d'avant la
    // migration. Un DEFAULT dans la base l'aurait remplie — et toutes les
    // parties déjà jouées auraient été relues au nouveau chrono.
    await db.run(sql`INSERT INTO solo_session (id, username, question_ids) VALUES ('seance-d-avant', ${JOUEUR}, '[]')`);
    await db.run(
      sql`INSERT INTO duel_session (id, code, host_username, question_ids) VALUES ('duel-d-avant', 'AVANT', ${JOUEUR}, '[]')`,
    );
    await db.run(sql`INSERT INTO partie (id, code, host_username, question_ids) VALUES ('partie-d-avant', 'AVAN2', ${JOUEUR}, '[]')`);

    assert.equal((await db.select().from(soloSession).where(eq(soloSession.id, "seance-d-avant")).get())?.chronoVersion, null);
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.id, "duel-d-avant")).get())?.chronoVersion, null);
    assert.equal((await db.select().from(partie).where(eq(partie.id, "partie-d-avant")).get())?.chronoVersion, null);
  });
});
