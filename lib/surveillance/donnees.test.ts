import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { enregistrerErreur } from "@/lib/erreurs/journal";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { chargerLaSurveillance } from "./donnees";

/** Debug › Surveillance : ce que la page lit de nos propres tables. */
let cleanup: () => void;
before(async () => {
  ({ cleanup } = await useTestDb());
});
after(() => cleanup());

describe("la surveillance", () => {
  it("compte les humains du jour sans les bots, les parties et les séances, et les erreurs par origine", async () => {
    const hote = "demo:Lea|sur001";
    const { id } = await creerPartie(hote, { count: 5 });
    await reglerLesBots(id, hote, 3);
    await lancerPartie(id, hote);
    await creerSeance("demo:Noe|sur002", { count: 5, theme: null });
    await enregistrerErreur({ username: "x", ou: "serveur · GET /", message: "panne" });
    await enregistrerErreur({ username: "x", ou: "salle de duel", message: "rapport" });

    const s = await chargerLaSurveillance();
    assert.equal(s.frequentation.length, 14);
    const aujourdhui = s.frequentation.at(-1)!;
    assert.equal(aujourdhui.humains, 2, JSON.stringify(aujourdhui));
    assert.equal(aujourdhui.classique, 1);
    assert.equal(aujourdhui.seances, 1);
    const err = s.erreurs.at(-1)!;
    assert.deepEqual([err.serveur, err.navigateur], [1, 1]);
    assert.ok(s.consommation.duMois > 0);
    assert.equal(s.consommation.quota, 1_000_000);
  });

  it("sonde les deux bases", async () => {
    const s = await chargerLaSurveillance();
    assert.equal(s.sante.jeu.ok, true);
    assert.equal(typeof s.sante.questions.ms, "number");
  });

  it("dit si l'alerte Discord est branchée, jamais son adresse", async () => {
    process.env.ALERTE_DISCORD_WEBHOOK = "https://discord.example/secret";
    const s = await chargerLaSurveillance();
    delete process.env.ALERTE_DISCORD_WEBHOOK;
    assert.equal(s.alertesBranchees, true);
    assert.doesNotMatch(JSON.stringify(s), /secret/);
  });
});
