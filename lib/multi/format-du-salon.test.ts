import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieMatch } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { estBot } from "./bots";
import { changerDeFormat, seulAvecSesBots, themeDuProgramme } from "./format-du-salon";
import { joueursDuMatch, reglerLesBotsMatch } from "./match";
import { creerPartie, joueursDe, modifierReglagesPartie, reglerLesBots, rejoindrePartie } from "./salle";

/**
 * Le salon, devenu l'écran unique d'avant la partie (Pierre, le 30 octobre
 * 2026) : ce que la configuration réglait — les bots d'un geste, les
 * matières, le format — se règle désormais à table.
 */
const HOTE = "demo:Pierre|fds001";
const INVITE = "demo:Tony|fds002";
const THEME = "cg-salon";
const AUTRE = "cg-salon-2";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([
    { slug: THEME, name: "Salon", questions: 12 },
    { slug: AUTRE, name: "Autre salon", questions: 12 },
  ]);
});
after(() => cleanup());

const botsDe = async (id: string) => (await joueursDe(db, id)).filter((j) => estBot(j.username)).length;

describe("les bots, d'un geste", () => {
  it("s'assoient jusqu'au nombre voulu, puis repartent du dernier arrivé", async () => {
    const { id } = await creerPartie(HOTE, { count: 5 });
    await reglerLesBots(id, HOTE, 3);
    assert.equal(await botsDe(id), 3);
    const avant = (await joueursDe(db, id)).map((j) => j.username);
    await reglerLesBots(id, HOTE, 1);
    const apres = (await joueursDe(db, id)).map((j) => j.username);
    assert.deepEqual(apres, avant.slice(0, 2));
  });

  it("ne dépassent jamais la table, et n'obéissent qu'à l'hôte", async () => {
    const { id, code } = await creerPartie(HOTE, { count: 5 });
    await rejoindrePartie(code, INVITE);
    await reglerLesBots(id, INVITE, 3);
    assert.equal(await botsDe(id), 0);
    await reglerLesBots(id, HOTE, 7);
    assert.equal((await joueursDe(db, id)).length, 8);
  });

  it("se règlent aussi au salon des Playoffs", async () => {
    const { changement } = await salonDePlayoffs();
    await reglerLesBotsMatch(changement, HOTE, 3);
    assert.equal((await joueursDuMatch(db, changement)).filter((j) => estBot(j.username)).length, 3);
  });
});

describe("les matières, au salon", () => {
  it("tirent d'autres questions quand elles changent", async () => {
    // Un compte réel : une démonstration ne joue que son petit lot, sans matière.
    const hote = "salon-reel-1";
    const { id } = await creerPartie(hote, { count: 5, theme: THEME });
    await modifierReglagesPartie(id, hote, { theme: AUTRE });
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.theme, AUTRE);
    assert.equal(p.questionIds.length, 5);
    assert.ok(p.questionIds.every((q) => q.startsWith(AUTRE)), p.questionIds.join(" "));
  });
});

/** Un salon de partie rapide, devenu un BO3 par la tuile du format. */
async function salonDePlayoffs() {
  const { id } = await creerPartie(HOTE, { count: 5, timerSeconds: 20 });
  await reglerLesBots(id, HOTE, 2);
  const r = await changerDeFormat({ genre: "partie", id }, HOTE, 3);
  assert.ok("ou" in r, JSON.stringify(r));
  return { avant: id, changement: r.ou.split("/").at(-1)! };
}

describe("le format, au salon", () => {
  it("passe d'une partie rapide à des Playoffs avec les mêmes réglages et les mêmes bots, et ferme l'ancien salon", async () => {
    const { avant, changement } = await salonDePlayoffs();
    const m = (await db.select().from(partieMatch).where(eq(partieMatch.id, changement)).get())!;
    assert.deepEqual([m.maxRounds, m.roundQuestions, m.timerSeconds, m.status], [3, 5, 20, "waiting"]);
    assert.equal((await joueursDuMatch(db, changement)).filter((j) => estBot(j.username)).length, 2);
    const ancien = (await db.select().from(partie).where(eq(partie.id, avant)).get())!;
    assert.equal(ancien.status, "abandoned");
  });

  it("revient à une partie rapide", async () => {
    const { changement } = await salonDePlayoffs();
    const r = await changerDeFormat({ genre: "match", id: changement }, HOTE, "rapide");
    assert.ok("ou" in r && r.ou.startsWith("/multi/") && !r.ou.startsWith("/multi/match/"), JSON.stringify(r));
    const m = (await db.select().from(partieMatch).where(eq(partieMatch.id, changement)).get())!;
    assert.equal(m.status, "abandoned");
  });

  it("reste un réglage du match entre deux formats de Playoffs", async () => {
    const { changement } = await salonDePlayoffs();
    assert.deepEqual(await changerDeFormat({ genre: "match", id: changement }, HOTE, 5), { ou: `/multi/match/${changement}` });
    const m = (await db.select().from(partieMatch).where(eq(partieMatch.id, changement)).get())!;
    assert.equal(m.maxRounds, 5);
  });

  it("ne change plus de table dès que quelqu'un s'est assis", async () => {
    const { id, code } = await creerPartie(HOTE, { count: 5 });
    await rejoindrePartie(code, INVITE);
    const r = await changerDeFormat({ genre: "partie", id }, HOTE, 3);
    assert.ok("refus" in r);
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "waiting");
  });
});

describe("le format, appelé à la main", () => {
  // Audit du 1er décembre 2026 : l'action serveur s'appelle avec n'importe quoi.
  it("refuse un genre de salon inconnu, au lieu d'ouvrir des Playoffs hors quota", async () => {
    const { id } = await creerPartie(HOTE, { count: 5 });
    const avant = (await db.select().from(partieMatch).all()).length;
    const r = await changerDeFormat({ genre: "x" as "partie", id }, HOTE, 3);
    assert.ok("refus" in r, JSON.stringify(r));
    assert.equal((await db.select().from(partieMatch).all()).length, avant, "un match a été ouvert");
  });

  it("refuse un nombre de manches hors de la liste, sans rien construire", async () => {
    const { id } = await creerPartie(HOTE, { count: 5, theme: THEME });
    for (const format of [200_000_000, 4, -3, 0, Number.NaN, "7" as unknown as number]) {
      const r = await changerDeFormat({ genre: "partie", id }, HOTE, format);
      assert.ok("refus" in r, `${format} : ${JSON.stringify(r)}`);
    }
    const p = (await db.select().from(partie).where(eq(partie.id, id)).get())!;
    assert.equal(p.status, "waiting", "le salon a été fermé");
  });

  it("refuse aussi un format de match hors de la liste entre deux Playoffs", async () => {
    const { changement } = await salonDePlayoffs();
    const r = await changerDeFormat({ genre: "match", id: changement }, HOTE, 1_000);
    assert.ok("refus" in r, JSON.stringify(r));
    const m = (await db.select().from(partieMatch).where(eq(partieMatch.id, changement)).get())!;
    assert.equal(m.maxRounds, 3);
  });
});

describe("ce que le format regarde", () => {
  it("l'hôte seul avec ses bots", () => {
    assert.equal(seulAvecSesBots([{ username: HOTE }, { username: "bot:bip" }], HOTE), true);
    assert.equal(seulAvecSesBots([{ username: HOTE }, { username: INVITE }], HOTE), false);
  });

  it("la matière d'un programme : la même partout, sinon toutes", () => {
    assert.equal(themeDuProgramme([THEME, THEME, THEME]), THEME);
    assert.equal(themeDuProgramme([THEME, AUTRE, null]), null);
  });
});
