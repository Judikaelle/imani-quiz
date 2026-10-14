import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq, sql } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieMatch, partieMatchJoueur } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import {
  arbitrerPartieMatch,
  creerPartieMatch,
  etatPartieMatchPourLecteur,
  lancerMancheSuivante,
  lancerPartieMatch,
  lirePartieMatch,
  modifierReglagesMatch,
  programmeAuFormat,
  rejoindrePartieMatch,
} from "./match";
import { MULTI_MAX_JOUEURS } from "./regles";

/**
 * Les Playoffs à plusieurs, contre une vraie base.
 *
 * Comptes de démonstration : ils jouent sur le petit pool local, et ces
 * règles — qui lance, quand une manche existe — ne regardent pas le contenu.
 */
const HOTE = "demo:Pierre|aaa111";
const INVITE = "demo:Tony|bbb222";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const mancheDe = (matchId: string, round: number) =>
  db
    .select()
    .from(partie)
    .where(and(eq(partie.matchId, matchId), eq(partie.matchRound, round)))
    .get();

/** Un BO3 à deux, lancé : la manche 1 existe et tourne. */
async function matchLance() {
  const { id, code } = await creerPartieMatch(HOTE, { maxRounds: 3, roundQuestions: 3 });
  await rejoindrePartieMatch(code, INVITE);
  await lancerPartieMatch(id, HOTE);
  return id;
}

/**
 * La manche jouée ET son projecteur passé — le classement est à l'écran,
 * `depuisMs` millisecondes plus tôt.
 */
async function terminerLaManche(matchId: string, round: number, depuisMs = 0) {
  const manche = (await mancheDe(matchId, round))!;
  await db
    .update(partie)
    .set({
      status: "finished",
      revealIndex: manche.questionIds.length,
      revealStartedAt: new Date(Date.now() - depuisMs),
    })
    .where(eq(partie.id, manche.id))
    .run();
}

describe("créer des Playoffs à plusieurs — des réglages bornés", () => {
  it("ramène un format inconnu au BO3, un chrono nul au plus court, et pas plus de sept bots", async () => {
    const { id } = await creerPartieMatch(HOTE, { maxRounds: 1000, roundQuestions: 3, timerSeconds: 0, bots: 99 });
    const match = (await db.select().from(partieMatch).where(eq(partieMatch.id, id)).get())!;
    assert.equal(match.maxRounds, 3);
    assert.equal(match.timerSeconds, 5);
    assert.equal(match.themes.length, 3);
    const assis = await db.select().from(partieMatchJoueur).where(eq(partieMatchJoueur.matchId, id)).all();
    assert.equal(assis.length, MULTI_MAX_JOUEURS);
  });
});

describe("la manche suivante n'existe que quand on la lance", () => {
  it("l'arbitre ne la crée pas à la fin des questions — son chrono tournerait pendant le projecteur", async () => {
    const id = await matchLance();
    await terminerLaManche(id, 1);
    await arbitrerPartieMatch(id, HOTE);
    assert.equal(await mancheDe(id, 2), undefined);
  });

  it("le meneur la lance, et son chrono part de là, pas d'avant", async () => {
    const id = await matchLance();
    await terminerLaManche(id, 1);
    const avant = Date.now();
    await lancerMancheSuivante(id, HOTE);
    const manche = await mancheDe(id, 2);
    assert.ok(manche, "la manche 2 aurait dû être créée");
    assert.equal(manche.status, "playing");
    assert.ok(manche.questionStartedAt!.getTime() >= avant - 1_000, "le chrono ne doit pas être déjà entamé");
    assert.equal((await lirePartieMatch(id))!.activeRound, 2);
  });

  it("un autre joueur attend le meneur, tant que le classement vient d'apparaître", async () => {
    const id = await matchLance();
    await terminerLaManche(id, 1);
    await lancerMancheSuivante(id, INVITE);
    assert.equal(await mancheDe(id, 2), undefined);
  });

  it("…mais prend la main si le meneur ne lance pas — un onglet oublié ne fige pas le match", async () => {
    const id = await matchLance();
    await terminerLaManche(id, 1, 60_000);
    await lancerMancheSuivante(id, INVITE);
    assert.ok(await mancheDe(id, 2));
  });

  it("personne ne lance tant que la manche se joue", async () => {
    const id = await matchLance();
    await lancerMancheSuivante(id, HOTE);
    assert.equal(await mancheDe(id, 2), undefined);
  });

  it("un autre joueur ne lance pas pendant le projecteur, même après le délai", async () => {
    const id = await matchLance();
    const manche = (await mancheDe(id, 1))!;
    await db
      .update(partie)
      .set({ status: "finished", revealIndex: 0, revealStartedAt: new Date(Date.now() - 60_000) })
      .where(eq(partie.id, manche.id))
      .run();
    await lancerMancheSuivante(id, INVITE);
    assert.equal(await mancheDe(id, 2), undefined);
  });

  it("ne crée qu'une manche quand deux lancements se croisent", async () => {
    const id = await matchLance();
    await terminerLaManche(id, 1, 60_000);
    await Promise.all([lancerMancheSuivante(id, HOTE), lancerMancheSuivante(id, INVITE)]);
    const manches = await db.select().from(partie).where(eq(partie.matchId, id)).all();
    assert.equal(manches.length, 2);
  });
});

/** La coupure simulée, où qu'elle soit dans la chaîne des causes : drizzle enveloppe l'erreur de SQLite. */
function estLaCoupure(erreur: unknown): boolean {
  for (let e: unknown = erreur; e instanceof Error; e = e.cause) if (/coupure simulée/.test(e.message)) return true;
  return false;
}

describe("une manche s'écrit d'un seul tenant", () => {
  it("une manche dont l'effectif ne s'écrit pas n'existe pas, et se relance", async () => {
    // Une coupure simulée entre la manche et ses joueurs. En deux écritures,
    // la manche restait sans personne : chacun s'y voyait refuser, et comme
    // elle « se jouait », personne ne pouvait plus en lancer une autre — le
    // match restait figé pour toute la table.
    const id = await matchLance();
    await terminerLaManche(id, 1, 60_000);
    await db.run(
      sql.raw(
        "CREATE TRIGGER coupure_manche BEFORE INSERT ON partie_joueur WHEN (SELECT match_round FROM partie WHERE id = NEW.partie_id) = 2 BEGIN SELECT RAISE(ABORT, 'coupure simulée'); END",
      ),
    );
    try {
      await assert.rejects(lancerMancheSuivante(id, HOTE), estLaCoupure);
    } finally {
      await db.run(sql.raw("DROP TRIGGER coupure_manche"));
    }
    assert.equal(await mancheDe(id, 2), undefined, "une manche sans joueurs est restée");

    await lancerMancheSuivante(id, HOTE);
    const manche = await mancheDe(id, 2);
    assert.ok(manche, "la manche 2 aurait dû se créer au lancement suivant");
    const assis = await db.select().from(partieJoueur).where(eq(partieJoueur.partieId, manche.id)).all();
    assert.equal(assis.length, 2);
  });
});

/** Les tables lues pendant `faire`, une entrée par lecture — même instrument que lib/multi/salle-jeu.test.ts. */
async function tablesLues(faire: () => Promise<unknown>): Promise<string[]> {
  const client = (db as unknown as { $client: { execute: (...args: unknown[]) => Promise<unknown> } }).$client;
  const execute = client.execute;
  const lues: string[] = [];
  client.execute = (...args: unknown[]) => {
    const instruction = args[0] as string | { sql?: string };
    const texte = typeof instruction === "string" ? instruction : (instruction.sql ?? "");
    const table = /^select [\s\S]*? from "(\w+)"/.exec(texte)?.[1];
    if (table) lues.push(table);
    return execute.apply(client, args);
  };
  try {
    await faire();
  } finally {
    client.execute = execute;
  }
  return lues;
}

describe("le relevé du match", () => {
  it("ne relit pas le match, ses joueurs ni ses manches après l'arbitre", async () => {
    // L'arbitre du match et la lecture de son état lisaient chacun les trois :
    // sept allers-retours en série par relevé, chez chaque joueur.
    const id = await matchLance();
    const lues = await tablesLues(() => etatPartieMatchPourLecteur(id, INVITE));
    const fois = (table: string) => lues.filter((t) => t === table).length;
    assert.equal(fois("partie_match"), 1, `lectures : ${lues.join(", ")}`);
    assert.equal(fois("partie"), 1, `lectures : ${lues.join(", ")}`);
    // Une pour l'appartenance, une pour l'effectif.
    assert.equal(fois("partie_match_joueur"), 2, `lectures : ${lues.join(", ")}`);
  });

  it("relit après l'arbitre, quand il a écrit", async () => {
    // Tout le monde est parti sauf un : l'arbitre arrête le match, et l'état
    // lu ensuite doit le dire.
    const id = await matchLance();
    await db
      .update(partieMatchJoueur)
      .set({ abandonne: true })
      .where(and(eq(partieMatchJoueur.matchId, id), eq(partieMatchJoueur.username, INVITE)))
      .run();
    const lu = await etatPartieMatchPourLecteur(id, HOTE);
    assert.equal(lu.quoi, "etat");
    if (lu.quoi === "etat") assert.equal(lu.etat.status, "abandoned", "l'état lu est celui d'avant l'arbitrage");
  });
});

/**
 * L'hôte retouche les réglages au salon des Playoffs (14 octobre 2026) : le
 * format, les questions par manche et le temps, sans recréer le salon.
 */
describe("modifierReglagesMatch — les réglages retouchés au salon", () => {
  const lireMatch = async (id: string) => (await db.select().from(partieMatch).where(eq(partieMatch.id, id)).get())!;

  it("change le format, les questions par manche et le temps — et le programme suit", async () => {
    const { id } = await creerPartieMatch(HOTE, { maxRounds: 3, roundQuestions: 3, timerSeconds: 15 });
    await modifierReglagesMatch(id, HOTE, { maxRounds: 5, roundQuestions: 7, timerSeconds: 20 });
    const m = await lireMatch(id);
    assert.equal(m.maxRounds, 5);
    assert.equal(m.roundQuestions, 7);
    assert.equal(m.timerSeconds, 20);
    assert.equal(m.themes.length, 5, "le programme n'a pas suivi le format");
  });

  it("ramène un format inconnu au plus court, comme la création", async () => {
    const { id } = await creerPartieMatch(HOTE, { maxRounds: 5, roundQuestions: 3 });
    await modifierReglagesMatch(id, HOTE, { maxRounds: 1000 });
    const m = await lireMatch(id);
    assert.equal(m.maxRounds, 3);
    assert.equal(m.themes.length, 3);
  });

  it("n'écoute que l'hôte, et seulement avant la manche 1", async () => {
    const { id, code } = await creerPartieMatch(HOTE, { maxRounds: 3, roundQuestions: 3, timerSeconds: 15 });
    await rejoindrePartieMatch(code, INVITE);
    await modifierReglagesMatch(id, INVITE, { timerSeconds: 30 });
    assert.equal((await lireMatch(id)).timerSeconds, 15);

    await lancerPartieMatch(id, HOTE);
    await modifierReglagesMatch(id, HOTE, { timerSeconds: 30, maxRounds: 5 });
    const m = await lireMatch(id);
    assert.equal(m.timerSeconds, 15);
    assert.equal(m.maxRounds, 3);
  });
});

describe("programmeAuFormat — le programme des matières suit le format", () => {
  it("garde les manches déjà décidées, et ne tire que celles en plus", () => {
    const tirees: number[] = [];
    const tirer = (n: number) => {
      tirees.push(n);
      return Array.from({ length: n }, () => "cg-tiree");
    };
    assert.deepEqual(programmeAuFormat(["cg-a", null, "cg-c"], 5, tirer), ["cg-a", null, "cg-c", "cg-tiree", "cg-tiree"]);
    assert.deepEqual(tirees, [2]);
  });

  it("coupe ce qui dépasse, sans rien tirer", () => {
    const tirer = () => assert.fail("rien ne devait se tirer");
    assert.deepEqual(programmeAuFormat(["cg-a", "cg-b", "cg-c", "cg-d", "cg-e"], 3, tirer), ["cg-a", "cg-b", "cg-c"]);
  });
});
