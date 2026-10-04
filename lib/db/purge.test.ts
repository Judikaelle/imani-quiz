import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelMatch, duelSession, partie, partieJoueur, partieMatch, partieMatchJoueur } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { purgerVieillesParties } from "./purge";

/**
 * `npm run purger` ne regardait que les duels : les parties à plusieurs et
 * les salons de Playoffs s'accumulaient sans fin.
 */
let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const VIEUX = new Date(Date.now() - 60 * 24 * 3600 * 1000);
const SEUIL = Math.floor(Date.now() / 1000) - 30 * 24 * 3600;
const client = () => createClient({ url: process.env.TURSO_DUEL_DATABASE_URL! });
let n = 0;
const code = () => `P${n++}`;

async function vieillePartie(status: "waiting" | "abandoned" | "finished", matchId: string | null = null, matchRound: number | null = null) {
  const p = await db
    .insert(partie)
    .values({ code: code(), hostUsername: "pierre", questionIds: ["q"], status, createdAt: VIEUX, matchId, matchRound })
    .returning()
    .get();
  await db.insert(partieJoueur).values({ partieId: p.id, username: "pierre", joinedAtMs: 0 }).run();
  return p.id;
}

async function vieuxMatchMulti(status: "waiting" | "abandoned") {
  const m = await db
    .insert(partieMatch)
    .values({ code: code(), hostUsername: "pierre", maxRounds: 3, roundQuestions: 3, themes: [null, null, null], status, createdAt: VIEUX })
    .returning()
    .get();
  await db.insert(partieMatchJoueur).values({ matchId: m.id, username: "pierre", joinedAtMs: 0 }).run();
  return m.id;
}

const existe = {
  partie: async (id: string) => !!(await db.select().from(partie).where(eq(partie.id, id)).get()),
  match: async (id: string) => !!(await db.select().from(partieMatch).where(eq(partieMatch.id, id)).get()),
};

describe("purgerVieillesParties", () => {
  it("annonce sans rien effacer tant qu'on ne dit pas --vraiment", async () => {
    const id = await vieillePartie("waiting");
    const { categories } = await purgerVieillesParties(client(), SEUIL, false);
    assert.ok(categories.some((c) => c.quoi === "parties à plusieurs" && c.n >= 1));
    assert.ok(await existe.partie(id));
  });

  it("efface les vieilles parties à plusieurs jamais jouées, et les salons de Playoffs vides", async () => {
    const salon = await vieillePartie("waiting");
    const quittee = await vieillePartie("abandoned");
    const match = await vieuxMatchMulti("abandoned");
    const manche = await vieillePartie("abandoned", match, 1);
    await purgerVieillesParties(client(), SEUIL, true);
    assert.equal(await existe.partie(salon), false);
    assert.equal(await existe.partie(quittee), false);
    assert.equal(await existe.match(match), false);
    assert.equal(await existe.partie(manche), false);
  });

  it("ne touche jamais une partie terminée — ni un match qui en a une", async () => {
    const finie = await vieillePartie("finished");
    const match = await vieuxMatchMulti("abandoned");
    const jouee = await vieillePartie("finished", match, 1);
    await purgerVieillesParties(client(), SEUIL, true);
    assert.ok(await existe.partie(finie));
    assert.ok(await existe.match(match), "un match abandonné après une manche jouée garde son histoire");
    assert.ok(await existe.partie(jouee));
  });

  it("efface aussi les Playoffs du duel jamais joués, et garde les récents", async () => {
    const vieux = await db
      .insert(duelMatch)
      .values({ code: code(), hostUsername: "pierre", maxRounds: 3, roundQuestions: 3, themes: [null, null, null], status: "waiting", createdAt: VIEUX })
      .returning()
      .get();
    await db.insert(duelSession).values({ code: code(), hostUsername: "pierre", questionIds: ["q"], matchId: vieux.id, matchRound: 1, createdAt: VIEUX }).run();
    const recent = await db.insert(partie).values({ code: code(), hostUsername: "pierre", questionIds: ["q"] }).returning().get();

    await purgerVieillesParties(client(), SEUIL, true);
    assert.equal(await db.select().from(duelMatch).where(eq(duelMatch.id, vieux.id)).get(), undefined);
    assert.equal((await db.select().from(duelSession).where(eq(duelSession.matchId, vieux.id)).all()).length, 0);
    assert.ok(await existe.partie(recent.id), "un salon de moins de trente jours reste");
  });
});

describe("les clés étrangères réelles de la base de jeu", () => {
  it("partie.match_id n'a pas la cascade que le schéma déclare", async () => {
    // Venue par ALTER TABLE … REFERENCES, sans ON DELETE (migration 0008) : la
    // base est en NO ACTION, quoi que dise schema.ts — et drizzle-kit, qui
    // croit la cascade en place, ne produira jamais de correctif. La rétablir
    // demande de reconstruire la table, donc l'accord de Pierre. D'ici là, un
    // match ne s'efface qu'après ses manches, comme le fait la purge.
    const base = client();
    const cles = await base.execute("pragma foreign_key_list(partie)");
    base.close();
    assert.equal(cles.rows.find((r) => r.from === "match_id")?.on_delete, "NO ACTION");
  });

  it("sont appliquées par un client libsql neuf", async () => {
    // Le commentaire de purge.ts affirmait l'inverse.
    const base = client();
    const r = await base.execute("pragma foreign_keys");
    base.close();
    assert.equal(Number(r.rows[0].foreign_keys), 1);
  });
});
