import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SeanceListee } from "@/lib/solo/queries";
import type { Resultat } from "@/lib/stats/resultats";
import { historiqueDe, ligneDeMatch, ligneDeResultat, ligneDeSeance, type MatchJoue, parJour } from "./historique";

const noms = (theme: string | null) => (theme === null ? "Toutes les matières" : theme === "cg-histoire" ? "Histoire" : theme);

const resultat = (r: Partial<Resultat>): Resultat => ({
  id: "p1",
  genre: "partie",
  quand: new Date("2026-10-30T10:00:00Z"),
  theme: null,
  issue: "victoire",
  contre: { code: "multi", joueurs: 4 },
  bilan: { code: "rang", rang: 1, sur: 4 },
  lien: "/multi/p1",
  ...r,
});

const seance = (s: Partial<SeanceListee>): SeanceListee => ({
  id: "s1",
  total: 10,
  theme: "cg-histoire",
  createdAt: new Date("2026-10-30T09:00:00Z"),
  finishedAt: new Date("2026-10-30T09:10:00Z"),
  repondues: 10,
  justes: 8,
  ...s,
});

const match = (m: Partial<MatchJoue>): MatchJoue => ({
  id: "m1",
  quand: new Date("2026-10-29T19:00:00Z"),
  maxRounds: 3,
  joueurs: ["pierre", "tony"],
  wins: { pierre: 2, tony: 1 },
  vainqueurs: ["pierre"],
  themes: [null, null, null],
  ...m,
});

describe("l'historique", () => {
  it("met chaque mode dans la même forme de ligne, la plus récente en tête", () => {
    const lignes = historiqueDe(
      { resultats: [resultat({})], matchs: [match({})], seances: [seance({})] },
      "pierre",
      noms,
    );
    assert.deepEqual(
      lignes.map((l) => l.mode),
      ["multi", "entrainement", "playoffs"],
    );
    assert.equal(new Set(lignes.map((l) => l.cle)).size, 3);
  });

  it("dit le rang d'une partie à plusieurs, et le score d'un ancien duel avec son issue", () => {
    assert.deepEqual(ligneDeResultat(resultat({}), noms).resultat, { code: "rang", rang: 1, sur: 4 });
    const duel = ligneDeResultat(
      resultat({ genre: "duel", contre: { code: "duel", adversaire: "Tony" }, bilan: { code: "score", moi: 3, autre: 2 }, issue: "defaite", lien: null }),
      noms,
    );
    assert.deepEqual(duel.titre, { code: "duel", adversaire: "Tony" });
    assert.deepEqual(duel.resultat, { code: "score", moi: 3, autre: 2, issue: "defaite" });
    assert.equal(duel.lien, null);
  });

  it("un match de Playoffs : contre qui à deux, à combien au-delà, et l'issue avec les manches", () => {
    const aDeux = ligneDeMatch(match({}), "pierre", noms);
    assert.deepEqual(aDeux.titre, { code: "playoffs", bo: 3, adversaire: "Tony" });
    assert.deepEqual(aDeux.resultat, { code: "score", moi: 2, autre: 1, issue: "victoire" });
    assert.equal(aDeux.ton, "victoire");
    assert.equal(aDeux.lien, "/multi/match/m1");

    const aQuatre = ligneDeMatch(
      match({ joueurs: ["pierre", "tony", "bip", "watt"], wins: { pierre: 1, tony: 2, bip: 0 }, vainqueurs: ["tony"] }),
      "pierre",
      noms,
    );
    assert.deepEqual(aQuatre.titre, { code: "playoffs-table", bo: 3, joueurs: 4 });
    assert.deepEqual(aQuatre.resultat, { code: "score", moi: 1, autre: 2, issue: "defaite" });
    assert.equal(aQuatre.ton, "defaite");

    const partage = ligneDeMatch(match({ wins: { pierre: 1, tony: 1 }, vainqueurs: ["pierre", "tony"] }), "pierre", noms);
    assert.equal(partage.ton, "nul");
  });

  it("dit les matières d'un match : une seule pour tout le match, ou une par manche", () => {
    assert.deepEqual(ligneDeMatch(match({ themes: ["cg-histoire", "cg-histoire", "cg-histoire"] }), "pierre", noms).sousTitre, { code: "matiere", nom: "Histoire" });
    assert.deepEqual(ligneDeMatch(match({ themes: ["cg-histoire", null, null] }), "pierre", noms).sousTitre, { code: "manches" });
  });

  it("une séance finie mène à son bilan et se colore à sa part de justes ; en cours, elle se reprend", () => {
    const finie = ligneDeSeance(seance({}), noms);
    assert.deepEqual(finie.resultat, { code: "seance", justes: 8, repondues: 10 });
    assert.equal(finie.ton, "victoire");
    assert.equal(finie.lien, "/solo/s1/recap");
    assert.deepEqual(finie.sousTitre, { code: "seance", nom: "Histoire", questions: 10 });
    assert.equal(ligneDeSeance(seance({ justes: 3 }), noms).ton, "defaite");

    const enCours = ligneDeSeance(seance({ finishedAt: null, repondues: 2, justes: 1 }), noms);
    assert.deepEqual(enCours.resultat, { code: "a-reprendre" });
    assert.equal(enCours.ton, "en-cours");
    assert.equal(enCours.lien, "/solo/s1");
  });

  it("regroupe par jour sans réordonner, et rouvre un jour quand il revient", () => {
    const lignes = historiqueDe(
      {
        resultats: [resultat({ id: "a", quand: new Date("2026-10-30T10:00:00Z") }), resultat({ id: "b", quand: new Date("2026-10-29T10:00:00Z") })],
        matchs: [],
        seances: [seance({ id: "c", createdAt: new Date("2026-10-30T08:00:00Z") })],
      },
      "pierre",
      noms,
    );
    const groupes = parJour(lignes, (ms) => new Date(ms).toISOString().slice(0, 10));
    assert.deepEqual(
      groupes.map((g) => [g.jour, g.lignes.map((l) => l.cle)]),
      [
        ["2026-10-30", ["multi:a", "entrainement:c"]],
        ["2026-10-29", ["multi:b"]],
      ],
    );
  });
});
