import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieMatch, soloSession } from "@/lib/db/schema";
import { isDemoQuestionId } from "@/lib/duel/demo-questions";
import { seedThemes, useTestDb } from "@/lib/test-support/db";

/**
 * Un invité joue le vrai corpus (décision de Pierre, 9 décembre 2026).
 *
 * Jusque-là, un compte de démonstration ne tirait que dans une trentaine de
 * questions écrites à la main : la règle datait du corpus de Hyphe, et elle
 * aurait servi ce petit lot à quiconque arrive de l'accueil public. Le lot
 * reste le secours d'un corpus vide — voir lib/solo/demo.test.ts.
 */
let db: DrizzleDb;
let cleanup: () => void;
const INVITE = "demo:Léa|abc123";
const THEME = "cg-invites";

before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Invités", questions: 12 }]);
});
after(() => cleanup());

const duCorpus = (ids: readonly string[]) => ids.length > 0 && ids.every((id) => !isDemoQuestionId(id));

describe("un invité devant un corpus garni", () => {
  it("s'entraîne sur le corpus, dans la matière choisie", async () => {
    const { creerSeance } = await import("@/lib/solo/queries");
    const { id } = await creerSeance(INVITE, { count: 5, theme: THEME });
    const seance = await db.select().from(soloSession).where(eq(soloSession.id, id)).get();
    assert.ok(duCorpus(seance!.questionIds), `tiré dans le lot de démo : ${seance!.questionIds}`);
    assert.equal(seance!.theme, THEME);
  });

  it("ouvre une table multijoueur sur le corpus", async () => {
    const { creerPartie } = await import("@/lib/multi/salle");
    const { id } = await creerPartie(INVITE, { count: 5, theme: THEME });
    const p = await db.select().from(partie).where(eq(partie.id, id)).get();
    assert.ok(duCorpus(p!.questionIds), `tiré dans le lot de démo : ${p!.questionIds}`);
    assert.equal(p!.theme, THEME);
  });

  it("programme les manches d'un match sur les matières du corpus", async () => {
    const { creerPartieMatch } = await import("@/lib/multi/match");
    const { id } = await creerPartieMatch(INVITE, { maxRounds: 3, roundQuestions: 5, themeMode: "random-per-round" });
    const m = await db.select().from(partieMatch).where(eq(partieMatch.id, id)).get();
    assert.deepEqual(m!.themes, [THEME, THEME, THEME]);
  });
});
