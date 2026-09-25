import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { miserMulti, repondreMulti } from "./jeu";
import { MULTI_MAX_JOUEURS } from "./regles";
import { creerPartie, lancerPartie, rejoindrePartie } from "./salle";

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

describe("miserMulti — la certitude", () => {
  it("refuse une certitude qui n'est pas l'un des cinq niveaux — le barème rendrait NaN", async () => {
    const { id, questionId } = await partieLancee();
    await repondreMulti(id, HOTE, questionId, "peu importe");
    await miserMulti(id, HOTE, questionId, "absolument" as never);
    assert.equal((await reponseDe(id, HOTE))?.confidence, null);
  });

  it("accepte l'un des cinq niveaux", async () => {
    const { id, questionId } = await partieLancee();
    await repondreMulti(id, HOTE, questionId, "peu importe");
    await miserMulti(id, HOTE, questionId, "high");
    assert.equal((await reponseDe(id, HOTE))?.confidence, "high");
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
