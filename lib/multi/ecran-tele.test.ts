import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { etatDePartiePourLecteur } from "./etat";
import { avancerReveal } from "./jeu";
import { doitArbitrerMulti, meneurDe, peutMenerLeReveal } from "./regles";
import { basculerEcranTele, creerPartie, joueursDe, lancerPartie, quitterPartie, rejoindrePartie } from "./salle";

/**
 * L'écran télé : l'hôte ne joue pas, il montre — et garde la main.
 * Voir lib/multi/ecran-tele.ts.
 */
const TELE = "demo:Salon|ccc333";
const LEA = "demo:Léa|ddd444";
const INES = "demo:Inès|eee555";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const lirePartie = async (id: string) => (await db.select().from(partie).where(eq(partie.id, id)).get())!;
const assis = async (id: string) => (await joueursDe(db, id)).map((j) => j.username);

/** Un salon dont l'écran de l'hôte est la télé, et deux téléphones à table. */
async function salonTele() {
  const { id, code } = await creerPartie(TELE, { count: 3 });
  assert.deepEqual(await basculerEcranTele(id, TELE, true), { ok: true });
  await rejoindrePartie(code, LEA);
  await rejoindrePartie(code, INES);
  return { id, code };
}

describe("basculerEcranTele — l'hôte quitte la table", () => {
  it("n'assoit plus l'hôte, et le dit dans l'état sondé", async () => {
    const { id } = await salonTele();
    assert.deepEqual(await assis(id), [LEA, INES]);
    const lu = await etatDePartiePourLecteur(id, TELE);
    assert.equal(lu.quoi, "etat");
    assert.equal(lu.quoi === "etat" && lu.etat.ecranTele, true);
  });

  it("laisse la télé lancer la partie sans y être assise", async () => {
    const { id } = await salonTele();
    await lancerPartie(id, TELE);
    assert.equal((await lirePartie(id)).status, "playing");
  });

  it("ne rassoit pas la télé qui repasse par le lien d'invitation", async () => {
    const { id, code } = await salonTele();
    await rejoindrePartie(code, TELE);
    assert.deepEqual(await assis(id), [LEA, INES]);
  });

  it("rend sa place à l'hôte qui revient à la table", async () => {
    const { id } = await salonTele();
    assert.deepEqual(await basculerEcranTele(id, TELE, false), { ok: true });
    assert.ok((await assis(id)).includes(TELE));
    assert.equal((await lirePartie(id)).ecranTele, false);
  });

  it("refuse à un joueur de faire de son téléphone la télé", async () => {
    const { id } = await salonTele();
    assert.deepEqual(await basculerEcranTele(id, LEA, true), { refus: "interdit" });
    assert.ok((await assis(id)).includes(LEA));
  });

  it("refuse en royale : on y joue à cinquante, chacun chez soi", async () => {
    const { id } = await creerPartie(TELE, { count: 3, mode: "royale" });
    assert.deepEqual(await basculerEcranTele(id, TELE, true), { refus: "interdit" });
    assert.ok((await assis(id)).includes(TELE));
  });
});

describe("la télé en partie", () => {
  it("arrête la partie quand la télé s'en va : plus personne ne voit la question", async () => {
    const { id } = await salonTele();
    await lancerPartie(id, TELE);
    await quitterPartie(id, TELE);
    assert.equal((await lirePartie(id)).status, "abandoned");
  });

  it("mène le projecteur", async () => {
    const { id } = await salonTele();
    await db
      .update(partie)
      .set({ status: "finished", revealIndex: 0, revealStartedAt: new Date() })
      .where(eq(partie.id, id))
      .run();
    await avancerReveal(id, TELE, 0);
    assert.equal((await lirePartie(id)).revealIndex, 1);
  });
});

describe("les règles de la main, avec une télé", () => {
  const joueurs = [LEA, INES].map((username) => ({ username, abandonne: false }) as never);
  const p = { hostUsername: TELE, ecranTele: true, questionStartedAt: new Date(), timerSeconds: 15, revealStartedAt: new Date() };

  it("fait arbitrer la télé dès la première seconde, sans attendre le repli", () => {
    assert.equal(doitArbitrerMulti(p, joueurs, TELE, Date.now()), true);
    assert.equal(doitArbitrerMulti(p, joueurs, LEA, Date.now()), false);
  });

  it("donne le projecteur à la télé, et la désigne meneuse", () => {
    assert.equal(peutMenerLeReveal(p, joueurs, TELE, Date.now()), true);
    assert.equal(meneurDe(TELE, joueurs, true), TELE);
  });

  it("ne donne rien à l'hôte d'une partie sans télé qui n'est plus assis", () => {
    const sans = { ...p, ecranTele: false };
    assert.equal(doitArbitrerMulti(sans, joueurs, TELE, Date.now()), false);
    assert.equal(peutMenerLeReveal(sans, joueurs, TELE, Date.now()), false);
  });
});
