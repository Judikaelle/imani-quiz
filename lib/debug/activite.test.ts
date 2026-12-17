import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { getDuelDb } from "@/lib/duel/db";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { useTestDb } from "@/lib/test-support/db";
import { analyserLActivite, lireLesParties, mediane, type PartieLue } from "./activite";
import { periodeDemandee } from "./periode";

const maintenant = new Date("2026-12-17T15:30:00Z");
const p7 = periodeDemandee({}, maintenant); // du 11 au 17 décembre
const t = (iso: string) => Date.parse(iso);
const partie = (x: Partial<PartieLue> & Pick<PartieLue, "id" | "t" | "mode">): PartieLue => ({
  etat: "finie",
  langue: "fr",
  questions: 5,
  duree: null,
  humains: [],
  bots: 0,
  ...x,
});
const siege = (username: string, reponses = 5, parti = false) => ({ username, reponses, parti });

const PARTIES: PartieLue[] = [
  // Avant la période : Noé, il y a plus d'une semaine (donc pas nouveau), et Tom, dans la semaine d'avant.
  partie({ id: "noe-ancien", t: t("2026-12-01T10:00:00Z"), mode: "Entraînement", humains: [siege("demo:Noé|old")] }),
  partie({ id: "tom", t: t("2026-12-08T10:00:00Z"), mode: "Entraînement", duree: 600, humains: [siege("demo:Tom|t")] }),
  // Léa arrive le 12, et revient le 13 sous une autre identité.
  partie({ id: "lea", t: t("2026-12-12T10:00:00Z"), mode: "Entraînement", duree: 300, humains: [siege("demo:Léa|a")] }),
  // Dimanche 13, 21 h à Paris : Léa, Noé qui part après deux réponses, et un bot.
  partie({
    id: "multi",
    t: t("2026-12-13T20:00:00Z"),
    mode: "Multijoueur",
    duree: 240,
    humains: [siege("demo:Léa|b"), siege("demo:Noé|x", 2, true)],
    bots: 1,
  }),
  partie({ id: "royale", t: t("2026-12-14T09:00:00Z"), mode: "Battle Royale", etat: "non finie", langue: "en", humains: [siege("demo:Noé|y", 3)], bots: 2 }),
  // Sam arrive le 15, laisse sa séance après une réponse, et ne revient pas.
  partie({ id: "sam", t: t("2026-12-15T08:00:00Z"), mode: "Entraînement", etat: "non finie", humains: [siege("demo:Sam|z", 1, true)] }),
];

describe("l'activité de la période", () => {
  const a = analyserLActivite(PARTIES, p7);

  it("compte pseudos et parties, et la période d'avant", () => {
    assert.deepEqual(a.pseudos, { n: 3, avant: 1 });
    assert.deepEqual(a.parties, { n: 4, avant: 1 });
    assert.equal(a.seaux.length, 7);
    assert.deepEqual(a.seaux[2], { libelle: "13 déc.", multi: 1, royale: 0, seances: 0, pseudos: 2 });
    // Dimanche (6) à 21 h, heure de Paris.
    assert.equal(a.carte[6][21], 1);
    assert.equal(a.carte.flat().reduce((x, y) => x + y, 0), 4);
  });

  it("dit qui revient, par pseudo, et seulement quand le lendemain est passé", () => {
    assert.deepEqual([a.retour.unJour, a.retour.plusieursJours, a.retour.nouveaux], [1, 2, 2]);
    assert.deepEqual(a.retour.j1, { revenus: 1, sur: 2 });
    // Personne n'est arrivé il y a plus de sept jours entiers : trop tôt.
    assert.equal(a.retour.j7, null);
    // Tom, seul la semaine d'avant, avec une partie.
    assert.deepEqual(a.retour.partiesParPseudo, { mediane: 2, max: 2, qui: "Noé", medianeAvant: 1 });
    assert.deepEqual(
      a.nouveaux.map((n) => [n.pseudo, n.parties]),
      [
        ["Sam", 1],
        ["Léa", 2],
      ],
    );
    // Sur 24 heures, aucun lendemain n'est passé.
    assert.equal(analyserLActivite(PARTIES, periodeDemandee({ periode: "24h" }, maintenant)).retour.j1, null);
  });

  it("dit comment se passent les parties : durées, abandons, tables, bots, langues", () => {
    assert.deepEqual(
      a.durees.map((d) => [d.mode, d.moyenne, d.n, d.avant]),
      [
        ["Multijoueur", 240, 1, null],
        ["Battle Royale", null, 0, null],
        ["Entraînement", 300, 1, 600],
      ],
    );
    assert.deepEqual(
      a.deroule.map((d) => [d.mode, d.lancees, d.nonFinies, d.departs, d.sieges, d.questions]),
      [
        ["Multijoueur", 1, 0, 1, 2, [[3, 1]]],
        ["Battle Royale", 1, 1, 0, 1, []],
        ["Entraînement", 2, 1, 1, 2, [[2, 1]]],
      ],
    );
    assert.deepEqual(a.deroule[2].avant, { lancees: 1, nonFinies: 0, departs: 0, sieges: 1 });
    assert.deepEqual(
      a.tables.map((x) => x.n),
      [1, 1, 0, 0, 0],
    );
    assert.deepEqual(a.bots, { bots: 3, sieges: 6 });
    assert.deepEqual(a.langues, [
      { langue: "fr", n: 3 },
      { langue: "en", n: 1 },
    ]);
  });

  it("prend la médiane", () => {
    assert.equal(mediane([]), 0);
    assert.equal(mediane([3, 1, 2]), 2);
    assert.equal(mediane([4, 1, 2, 3]), 2.5);
  });
});

describe("la lecture des parties", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
  });
  after(() => cleanup());

  it("lit les tables sans compter les bots comme des personnes, et sépare en cours et laissé en plan", async () => {
    const hote = "demo:Lea|act001";
    const { id } = await creerPartie(hote, { count: 5 });
    await reglerLesBots(id, hote, 2);
    await lancerPartie(id, hote);
    const { id: seance } = await creerSeance("demo:Noe|act002", { count: 5, theme: null });
    // Une séance de la veille, jamais finie : laissée en plan.
    await getDuelDb().run(
      sql`insert into solo_session (id, username, question_ids, created_at) values ('act-vieille', 'demo:Sam|act003', '["a","b"]', unixepoch() - 86400)`,
    );
    // Un salon qui attend n'est pas une partie.
    await creerPartie("demo:Tom|act004", { count: 5 });

    const now = new Date();
    const lues = await lireLesParties(now.getTime() - 2 * 86_400_000, now.getTime() + 1000, now);
    assert.equal(lues.length, 3, JSON.stringify(lues));
    const multi = lues.find((x) => x.id === id)!;
    assert.deepEqual([multi.mode, multi.etat, multi.bots, multi.humains.map((h) => h.username)], ["Multijoueur", "en cours", 2, [hote]]);
    assert.equal(lues.find((x) => x.id === seance)!.etat, "en cours");
    const vieille = lues.find((x) => x.id === "act-vieille")!;
    assert.deepEqual([vieille.etat, vieille.questions, vieille.humains[0].parti], ["non finie", 2, true]);
  });
});
