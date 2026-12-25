import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { etatDePartiePourLecteur } from "./etat";
import { avancerReveal } from "./jeu";
import { doitArbitrerMulti, meneurDe, peutMenerLeReveal } from "./regles";
import { chefDeTable, issueAuTelephone, peutPiloter, sonDuTelephone } from "./ecran-tele";
import {
  basculerEcranTele,
  creerPartie,
  emettreEmoteMulti,
  joueursDe,
  lancerPartie,
  modifierReglagesPartie,
  quitterPartie,
  rejoindrePartie,
  rejouerALaTele,
  retirerDeLaTable,
} from "./salle";

/**
 * L'écran télé : l'hôte ne joue pas, il montre — et garde la main.
 * Voir lib/multi/ecran-tele.ts.
 */
const TELE = "demo:Salon|ccc333";
const LEA = "demo:Léa|ddd444";
const INES = "demo:Inès|eee555";
const NOE = "demo:Noé|fff666";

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

describe("la télécommande — le chef de table", () => {
  const p = { hostUsername: TELE, ecranTele: true };
  const j = (username: string, abandonne = false) => ({ username, abandonne });

  it("est la première personne arrivée qui reste, jamais un bot", () => {
    assert.equal(chefDeTable(p, [j("bot:Ada"), j(LEA), j(INES)]), LEA);
    assert.equal(chefDeTable(p, [j(LEA, true), j(INES)]), INES);
  });

  it("n'existe pas sans télé : l'hôte mène, assis à sa place", () => {
    assert.equal(chefDeTable({ ...p, ecranTele: false }, [j(LEA), j(INES)]), null);
    assert.equal(peutPiloter({ ...p, ecranTele: false }, [j(LEA), j(INES)], LEA), false);
  });

  it("lance la partie et règle le salon depuis son téléphone — pas les autres", async () => {
    const { id } = await salonTele();
    await modifierReglagesPartie(id, INES, { timerSeconds: 30 });
    assert.notEqual((await lirePartie(id)).timerSeconds, 30);
    await modifierReglagesPartie(id, LEA, { timerSeconds: 30 });
    assert.equal((await lirePartie(id)).timerSeconds, 30);
    await lancerPartie(id, INES);
    assert.equal((await lirePartie(id)).status, "waiting");
    await lancerPartie(id, LEA);
    assert.equal((await lirePartie(id)).status, "playing");
  });

  it("passe le projecteur — pas les autres, avant le repli", async () => {
    const { id } = await salonTele();
    await db.update(partie).set({ status: "finished", revealIndex: 0, revealStartedAt: new Date() }).where(eq(partie.id, id)).run();
    await avancerReveal(id, INES, 0);
    assert.equal((await lirePartie(id)).revealIndex, 0);
    await avancerReveal(id, LEA, 0);
    assert.equal((await lirePartie(id)).revealIndex, 1);
  });

  it("se lit dans l'état sondé", async () => {
    const { id } = await salonTele();
    const lu = await etatDePartiePourLecteur(id, INES);
    assert.equal(lu.quoi === "etat" && lu.etat.chefDeTable, LEA);
  });
});

describe("retirerDeLaTable — un téléphone parti", () => {
  it("libère sa place au salon, à la demande de la télé", async () => {
    const { id } = await salonTele();
    await retirerDeLaTable(id, TELE, INES);
    assert.deepEqual(await assis(id), [LEA]);
  });

  it("le marque parti en pleine partie, à la demande du chef de table", async () => {
    const { id } = await salonTele();
    await rejoindrePartie((await lirePartie(id)).code, NOE);
    await lancerPartie(id, TELE);
    await retirerDeLaTable(id, LEA, NOE);
    assert.equal((await joueursDe(db, id)).find((x) => x.username === NOE)?.abandonne, true);
  });

  it("refuse à un téléphone qui n'a pas la télécommande", async () => {
    const { id } = await salonTele();
    await retirerDeLaTable(id, INES, LEA);
    assert.deepEqual(await assis(id), [LEA, INES]);
  });

  it("ne sert pas hors du mode télé : l'hôte ne met personne dehors", async () => {
    const { id, code } = await creerPartie(TELE, { count: 3 });
    await rejoindrePartie(code, LEA);
    await retirerDeLaTable(id, TELE, LEA);
    assert.ok((await assis(id)).includes(LEA));
  });
});

describe("rejouerALaTele — la table garde ses places", () => {
  async function partieFinie() {
    const s = await salonTele();
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, s.id)).run();
    return s;
  }

  it("ouvre un salon télé où toute la table est déjà assise, dans le même ordre", async () => {
    const { id } = await partieFinie();
    const r = await rejouerALaTele(id, TELE);
    assert.ok("id" in r);
    const suite = await lirePartie(r.id);
    assert.equal(suite.status, "waiting");
    assert.equal(suite.ecranTele, true);
    assert.equal(suite.hostUsername, TELE);
    assert.deepEqual(await assis(r.id), [LEA, INES]);
    assert.equal((await lirePartie(id)).partieSuivante, r.id);
  });

  it("ne rassoit pas qui est parti en route", async () => {
    const { id } = await partieFinie();
    await db.update(partie).set({ status: "playing" }).where(eq(partie.id, id)).run();
    await quitterPartie(id, INES);
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    const r = await rejouerALaTele(id, LEA);
    assert.ok("id" in r);
    assert.deepEqual(await assis(r.id), [LEA]);
  });

  it("n'ouvre qu'une suite, même si la télé et le chef appuient tous les deux", async () => {
    const { id } = await partieFinie();
    const [a, b] = await Promise.all([rejouerALaTele(id, TELE), rejouerALaTele(id, LEA)]);
    assert.ok("id" in a && "id" in b);
    assert.equal(a.id, b.id);
  });

  it("ne repose pas les questions qui viennent d'être jouées", async () => {
    // Dix questions, cinq par partie : la suite n'a qu'un tirage neuf possible.
    await seedThemes([{ slug: "cg-cailloux", name: "Cailloux", questions: 10 }]);
    const { id, code } = await creerPartie(TELE, { count: 5, theme: "cg-cailloux" });
    await basculerEcranTele(id, TELE, true);
    await rejoindrePartie(code, LEA);
    await rejoindrePartie(code, INES);
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    const jouees = (await lirePartie(id)).questionIds;
    assert.equal(jouees.length, 5);
    const r = await rejouerALaTele(id, TELE);
    assert.ok("id" in r);
    assert.deepEqual((await lirePartie(r.id)).questionIds.filter((q) => jouees.includes(q)), []);
  });

  it("refuse une partie pas finie, et un téléphone sans télécommande", async () => {
    const { id } = await salonTele();
    assert.deepEqual(await rejouerALaTele(id, TELE), { refus: "interdit" });
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    assert.deepEqual(await rejouerALaTele(id, INES), { refus: "interdit" });
  });
});

describe("arriver en retard devant une télé", () => {
  it("attend la suivante plutôt que « introuvable », puis y entre par le même lien", async () => {
    const { id, code } = await salonTele();
    await lancerPartie(id, TELE);
    assert.deepEqual(await rejoindrePartie(code, NOE), { error: "en-cours" });
    assert.ok(!(await assis(id)).includes(NOE));
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    const suite = await rejouerALaTele(id, TELE);
    assert.ok("id" in suite);
    assert.deepEqual(await rejoindrePartie(code, NOE), { id: suite.id });
    assert.ok((await assis(suite.id)).includes(NOE));
  });

  it("fait attendre la suivante à qui a été sorti de la table en route, puis l'y fait entrer", async () => {
    const { id, code } = await salonTele();
    await rejoindrePartie(code, NOE);
    await lancerPartie(id, TELE);
    await retirerDeLaTable(id, TELE, NOE);
    assert.deepEqual(await rejoindrePartie(code, NOE), { error: "en-cours" });
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    const r = await rejouerALaTele(id, TELE);
    assert.ok("id" in r);
    assert.deepEqual(await rejoindrePartie(code, NOE), { id: r.id });
    assert.ok((await assis(r.id)).includes(NOE));
  });

  it("laisse rentrer qui était déjà à table", async () => {
    const { id, code } = await salonTele();
    await lancerPartie(id, TELE);
    assert.deepEqual(await rejoindrePartie(code, LEA), { id });
  });
});

describe("les emotes devant une télé", () => {
  it("partent aussi pendant le projecteur — c'est là qu'on rit", async () => {
    const { id } = await salonTele();
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    await emettreEmoteMulti(id, LEA, "😂");
    assert.equal((await joueursDe(db, id)).find((x) => x.username === LEA)?.emote, "😂");
  });
});

describe("ce que le téléphone dit à la fin", () => {
  it("gagne seul, ou partage la victoire", () => {
    assert.equal(issueAuTelephone(1, [1, 2, 3]), "victoire");
    assert.equal(issueAuTelephone(1, [1, 1, 3]), "victoire-partagee");
  });

  it("console la dernière place plutôt que de fêter un podium, même à deux ou trois", () => {
    assert.equal(issueAuTelephone(2, [1, 2]), "derniere");
    assert.equal(issueAuTelephone(3, [1, 2, 3]), "derniere");
    assert.equal(issueAuTelephone(4, [1, 2, 2, 4]), "derniere");
  });

  it("fête le podium, et laisse le reste au milieu", () => {
    assert.equal(issueAuTelephone(2, [1, 2, 3]), "podium");
    assert.equal(issueAuTelephone(3, [1, 2, 3, 4, 5]), "podium");
    assert.equal(issueAuTelephone(4, [1, 2, 3, 4, 5]), "milieu");
  });

  it("une table à égalité parfaite gagne toute ensemble", () => {
    assert.equal(issueAuTelephone(1, [1, 1]), "victoire-partagee");
  });
});

describe("les sons d'un téléphone devant la télé", () => {
  it("répond à ses gestes : chaque proposition, et la confiance qui engage", () => {
    for (const son of ["pick", "pick2", "pick3", "pick4", "commit"]) assert.ok(sonDuTelephone(son), son);
  });

  it("laisse à la télé ce qui raconte la partie, et ne double pas le toucher d'un survol", () => {
    for (const son of ["count3", "count1", "tick", "stinger", "waiting", "right", "wrong", "next", "win", "option"]) {
      assert.equal(sonDuTelephone(son), false, son);
    }
  });
});

