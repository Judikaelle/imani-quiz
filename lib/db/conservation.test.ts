import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse, retourJoueur, tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { appliquerLaConservation, COLONNES_D_IDENTITE } from "./conservation";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const JOUR = 24 * 3600_000;
const il_y_a = (jours: number) => new Date(Date.now() - jours * JOUR);
let n = 0;

async function partieJouee(username: string, quand: Date) {
  const p = await db
    .insert(partie)
    .values({ code: `C${n++}`, hostUsername: "pierre", questionIds: ["q"], status: "finished", createdAt: quand })
    .returning()
    .get();
  await db.insert(partieJoueur).values({ partieId: p.id, username, joinedAtMs: 0 }).run();
  await db.insert(partieReponse).values({ partieId: p.id, username, questionId: "q", correct: true, answeredAtMs: 0, createdAt: quand }).run();
}

describe("la conservation des données", () => {
  it("anonymise l'invité absent depuis un an, sans toucher aux parties ni aux autres", async () => {
    await partieJouee("demo:Vieux|aaa111", il_y_a(400));
    await partieJouee("demo:Recent|bbb222", il_y_a(400));
    await partieJouee("demo:Recent|bbb222", il_y_a(10));
    await partieJouee("tony", il_y_a(400));
    await db.insert(retourJoueur).values({ pseudo: "Vieux", username: "demo:Vieux|aaa111", message: "Bravo", createdAt: il_y_a(400) }).run();
    await db.insert(retourJoueur).values({ pseudo: "Ancien", username: null, message: "Traité", createdAt: il_y_a(800), traiteLe: il_y_a(500) }).run();
    await db.insert(retourJoueur).values({ pseudo: "Ancien", username: null, message: "Pas traité", createdAt: il_y_a(800) }).run();
    await db.insert(tentative).values([{ cle: "retour:ip:1.2.3.4", quandMs: Date.now() - 2 * JOUR }, { cle: "retour:ip:5.6.7.8", quandMs: Date.now() }]).run();

    const bilan = await appliquerLaConservation(createClient({ url: process.env.TURSO_DUEL_DATABASE_URL! }));
    assert.deepEqual(bilan, { adresses: 1, retours: 1, signalements: 0, invites: 1 });

    const joueurs = (await db.select().from(partieJoueur).all()).map((j) => j.username).sort();
    assert.deepEqual(joueurs, ["demo:Anonyme|aaa111", "demo:Recent|bbb222", "demo:Recent|bbb222", "tony"]);
    assert.equal((await db.select().from(partieReponse).where(eq(partieReponse.username, "demo:Anonyme|aaa111")).all()).length, 1);
    const retours = await db.select().from(retourJoueur).all();
    assert.deepEqual(retours.map((r) => [r.pseudo, r.message]), [["Anonyme", "Bravo"], ["Ancien", "Pas traité"]]);
    assert.deepEqual((await db.select().from(tentative).all()).map((t) => t.cle), ["retour:ip:5.6.7.8"]);
  });

  it("connaît chaque colonne d'identité de la base de jeu", () => {
    // Une table ajoutée avec un « username » garderait sinon le pseudo d'un invité parti.
    const schema = readFileSync("lib/db/schema.ts", "utf8");
    const declarees = [...schema.matchAll(/text\("((?:host_|guest_)?username)"/g)].length;
    assert.equal(COLONNES_D_IDENTITE.length, declarees);
  });
});
