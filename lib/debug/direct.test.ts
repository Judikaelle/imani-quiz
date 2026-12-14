import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerPartieMatch } from "@/lib/multi/match";
import { creerSeance } from "@/lib/solo/queries";
import { chargerLeDirect } from "./direct";

describe("qui joue en ce moment", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
  });
  after(() => cleanup());

  it("compte les personnes actives depuis cinq minutes, sans les bots, et liste leurs salons", async () => {
    const hote = "demo:Lea|dir001";
    const { id } = await creerPartie(hote, { count: 5 });
    await reglerLesBots(id, hote, 2);
    await lancerPartie(id, hote);
    await creerSeance("demo:Noe|dir002", { count: 5, theme: null });
    await creerPartieMatch("demo:Sam|dir003", { maxRounds: 5, roundQuestions: 3 });

    const d = await chargerLeDirect();
    assert.deepEqual([d.joueurs, d.salons, d.seances], [3, 2, 1], JSON.stringify(d));
    assert.equal(d.semaine.length, 7);
    assert.equal(d.semaine[6], 3);
    assert.deepEqual(d.semaine.slice(0, 6), [0, 0, 0, 0, 0, 0]);

    const rapide = d.enCours.find((s) => s.id === id)!;
    assert.equal(rapide.mode, "Partie rapide");
    assert.equal(rapide.statut, "playing");
    // Les bots sont à la table, même s'ils ne comptent pas parmi les joueurs.
    assert.equal(rapide.joueurs.length, 3);
    assert.ok(d.enCours.some((s) => s.mode === "Playoffs BO5" && s.statut === "waiting"), JSON.stringify(d.enCours));
  });

  it("oublie qui n'a rien fait depuis cinq minutes", async () => {
    const plusTard = new Date(Date.now() + 6 * 60_000);
    const d = await chargerLeDirect(plusTard);
    assert.deepEqual([d.joueurs, d.salons, d.seances, d.enCours.length], [0, 0, 0, 0]);
  });

  it("retrouve la même heure le lendemain dans la courbe", async () => {
    const demain = new Date(Date.now() + 86_400_000);
    const d = await chargerLeDirect(demain);
    assert.equal(d.joueurs, 0);
    assert.equal(d.semaine[5], 3);
  });
});
