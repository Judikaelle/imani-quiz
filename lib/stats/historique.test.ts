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
  contre: "Multijoueur à 4",
  bilan: "1er sur 4",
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
    assert.equal(ligneDeResultat(resultat({}), noms).resultat, "1er sur 4");
    const duel = ligneDeResultat(resultat({ genre: "duel", contre: "Tony", bilan: "3–2", issue: "defaite", lien: null }), noms);
    assert.equal(duel.titre, "Duel contre Tony");
    assert.equal(duel.resultat, "Défaite 3–2");
    assert.equal(duel.lien, null);
  });

  it("un match de Playoffs : contre qui à deux, à combien au-delà, et l'issue avec les manches", () => {
    const aDeux = ligneDeMatch(match({}), "pierre", noms);
    assert.equal(aDeux.titre, "Playoffs BO3 contre Tony");
    assert.equal(aDeux.resultat, "Victoire 2–1");
    assert.equal(aDeux.ton, "victoire");
    assert.equal(aDeux.lien, "/multi/match/m1");

    const aQuatre = ligneDeMatch(
      match({ joueurs: ["pierre", "tony", "bip", "watt"], wins: { pierre: 1, tony: 2, bip: 0 }, vainqueurs: ["tony"] }),
      "pierre",
      noms,
    );
    assert.equal(aQuatre.titre, "Playoffs BO3 à 4");
    assert.equal(aQuatre.resultat, "Défaite 1–2");
    assert.equal(aQuatre.ton, "defaite");

    const partage = ligneDeMatch(match({ wins: { pierre: 1, tony: 1 }, vainqueurs: ["pierre", "tony"] }), "pierre", noms);
    assert.equal(partage.ton, "nul");
  });

  it("dit les matières d'un match : une seule pour tout le match, ou une par manche", () => {
    assert.equal(ligneDeMatch(match({ themes: ["cg-histoire", "cg-histoire", "cg-histoire"] }), "pierre", noms).sousTitre, "Histoire");
    assert.equal(ligneDeMatch(match({ themes: ["cg-histoire", null, null] }), "pierre", noms).sousTitre, "Une matière par manche");
  });

  it("une séance finie mène à son bilan et se colore à sa part de justes ; en cours, elle se reprend", () => {
    const finie = ligneDeSeance(seance({}), noms);
    assert.equal(finie.resultat, "8 sur 10");
    assert.equal(finie.ton, "victoire");
    assert.equal(finie.lien, "/solo/s1/recap");
    assert.equal(finie.sousTitre, "Histoire · 10 questions");
    assert.equal(ligneDeSeance(seance({ justes: 3 }), noms).ton, "defaite");

    const enCours = ligneDeSeance(seance({ finishedAt: null, repondues: 2, justes: 1 }), noms);
    assert.equal(enCours.resultat, "À reprendre");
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
