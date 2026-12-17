import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createClient } from "@libsql/client";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { etapeDArrivee, partie, partieJoueur, partieReponse, retourJoueur, tentative } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { appliquerLaConservation, COLONNES_D_IDENTITE, effacerLePseudo } from "./conservation";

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
    // Le tunnel d'arrivée : 13 mois, comptés 390 jours.
    const arrivee = (visiteur: string, jours: number) =>
      ({ visiteur, etape: "accueil" as const, quandMs: Date.now() - jours * JOUR, appareil: "mobile" as const, source: "direct", langue: "fr" });
    await db.insert(etapeDArrivee).values([arrivee("v-ancien", 391), arrivee("v-recent", 389)]).run();

    const bilan = await appliquerLaConservation(createClient({ url: process.env.TURSO_DUEL_DATABASE_URL! }));
    assert.deepEqual(bilan, { adresses: 1, retours: 1, signalements: 0, invites: 1, arrivees: 1 });
    assert.deepEqual((await db.select().from(etapeDArrivee).all()).map((a) => a.visiteur), ["v-recent"]);

    const joueurs = (await db.select().from(partieJoueur).all()).map((j) => j.username).sort();
    assert.deepEqual(joueurs, ["demo:Anonyme|aaa111", "demo:Recent|bbb222", "demo:Recent|bbb222", "tony"]);
    assert.equal((await db.select().from(partieReponse).where(eq(partieReponse.username, "demo:Anonyme|aaa111")).all()).length, 1);
    const retours = await db.select().from(retourJoueur).all();
    assert.deepEqual(retours.map((r) => [r.pseudo, r.message]), [["Anonyme", "Bravo"], ["Ancien", "Pas traité"]]);
    assert.deepEqual((await db.select().from(tentative).all()).map((t) => t.cle), ["retour:ip:5.6.7.8"]);
  });

  it("efface un pseudo choisi dans Debug, sous chacune de ses identités, et lui seul", async () => {
    await partieJouee("demo:Pr0ut_Man|eff001", il_y_a(1));
    await partieJouee("demo:Pr0ut_Man|eff002", il_y_a(2));
    // « _ » est un joker de like : Pr0utXMan n'a rien à voir.
    await partieJouee("demo:Pr0utXMan|eff003", il_y_a(1));
    await partieJouee("demo:Pr0ut_Manon|eff004", il_y_a(1));
    await db.insert(retourJoueur).values({ pseudo: "Pr0ut_Man", username: "demo:Pr0ut_Man|eff001", message: "Coucou", createdAt: il_y_a(1) }).run();

    assert.equal(await effacerLePseudo(createClient({ url: process.env.TURSO_DUEL_DATABASE_URL! }), "Pr0ut_Man"), 2);

    const joueurs = (await db.select().from(partieJoueur).all()).map((j) => j.username).filter((u) => u.endsWith("eff001") || u.includes("|eff00"));
    assert.deepEqual(joueurs.sort(), ["demo:Anonyme|eff001", "demo:Anonyme|eff002", "demo:Pr0utXMan|eff003", "demo:Pr0ut_Manon|eff004"]);
    assert.equal((await db.select().from(partieReponse).where(eq(partieReponse.username, "demo:Anonyme|eff002")).all()).length, 1);
    const retour = (await db.select().from(retourJoueur).all()).find((r) => r.message === "Coucou")!;
    assert.deepEqual([retour.pseudo, retour.username], ["Anonyme", "demo:Anonyme|eff001"]);
  });

  it("connaît chaque colonne d'identité de la base de jeu", () => {
    // Une table ajoutée avec un « username » garderait sinon le pseudo d'un invité parti.
    const schema = readFileSync("lib/db/schema.ts", "utf8");
    const declarees = [...schema.matchAll(/text\("((?:host_|guest_)?username)"/g)].length;
    assert.equal(COLONNES_D_IDENTITE.length, declarees);
  });
});
