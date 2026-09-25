import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie, partieJoueur, partieReponse } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { DUEL_STAKE_GRACE_SECONDS } from "@/lib/duel/chrono";
import { etatDePartiePourLecteur } from "./etat";
import { arbitrerPartie, miserMulti, repondreMulti } from "./jeu";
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

/** Une royale à deux, lancée, première question ouverte depuis une seconde. */
async function royaleLancee(vies = 3) {
  const { id, code } = await creerPartie(HOTE, { count: 3, mode: "royale", viesInitiales: vies });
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

/**
 * Pose une réponse directement en base.
 *
 * Plutôt que de passer par `repondreMulti`, qui demanderait de connaître la
 * bonne réponse de la question tirée : ce qu'on vérifie ici est le décompte
 * des vies, pas le chemin d'une réponse.
 */
const poserUneReponse = (partieId: string, questionId: string, username: string, correct: boolean) =>
  db
    .insert(partieReponse)
    .values({ partieId, username, questionId, correct, choice: "x", answeredAtMs: 500, stakedAtMs: 600, confidence: "high" })
    .run();

/** Recule l'horloge au-delà du chrono et de sa grâce, puis fait arbitrer l'hôte. */
async function fermerLaQuestion(partieId: string) {
  const p = (await db.select().from(partie).where(eq(partie.id, partieId)).get())!;
  const recul = (p.timerSeconds + DUEL_STAKE_GRACE_SECONDS + 1) * 1_000;
  await db
    .update(partie)
    .set({ questionStartedAt: new Date(Date.now() - recul) })
    .where(eq(partie.id, partieId))
    .run();
  await arbitrerPartie(partieId, HOTE);
}

const viesDe = async (partieId: string) =>
  new Map(
    (
      await db
        .select({ username: partieJoueur.username, vies: partieJoueur.vies })
        .from(partieJoueur)
        .where(eq(partieJoueur.partieId, partieId))
        .all()
    ).map((r) => [r.username, r.vies] as const),
  );

describe("une partie royale", () => {
  it("retire une vie à qui se trompe et à qui se tait, pas à qui a juste", async () => {
    const { id, questionId } = await royaleLancee(3);
    await poserUneReponse(id, questionId, HOTE, true);
    // L'invité ne pose rien du tout : muet.
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "une bonne réponse ne coûte rien");
    assert.equal(apres.get(INVITE), 2, "le silence coûte une vie");
  });

  it("n'applique aucun décompte à une partie classique", async () => {
    // La colonne existe sur toutes les parties ; seule la royale la consomme.
    const { id, questionId } = await partieLancee();
    await poserUneReponse(id, questionId, HOTE, false);
    await fermerLaQuestion(id);

    const apres = await viesDe(id);
    assert.equal(apres.get(HOTE), 3, "les vies ne bougent pas hors royale");
    assert.equal(apres.get(INVITE), 3);
  });
});

describe("un éliminé ne joue plus, mais reste à table", () => {
  it("refuse la réponse d'un joueur éliminé, sans lever", async () => {
    // Un onglet resté ouvert, ou une requête forgée : le serveur doit se taire
    // et ne rien écrire. Lever ferait remonter une erreur à quelqu'un qui n'a
    // rien fait de mal — il regarde, c'est tout.
    const { id, questionId } = await royaleLancee(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();

    await repondreMulti(id, INVITE, questionId, "peu importe");

    assert.equal(await reponseDe(id, INVITE), undefined, "un éliminé n'écrit pas de réponse");
  });

  it("laisse un éliminé lire l'état de la partie", async () => {
    // C'est la moitié du mode : on continue de regarder.
    const { id } = await royaleLancee(1);
    await db
      .update(partieJoueur)
      .set({ vies: 0 })
      .where(and(eq(partieJoueur.partieId, id), eq(partieJoueur.username, INVITE)))
      .run();
    const vu = await etatDePartiePourLecteur(id, INVITE);
    assert.notEqual(vu.quoi, "interdit", "l'éliminé garde le droit de regarder");
  });
});
