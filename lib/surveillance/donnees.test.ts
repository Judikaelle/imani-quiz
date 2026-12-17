import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { chargerLaSurveillance, horaireDuCron, versionDistante } from "./donnees";

/** Debug › Surveillance : ce que la page lit de nos propres tables. */
let cleanup: () => void;
before(async () => {
  ({ cleanup } = await useTestDb());
});
after(() => cleanup());

describe("la surveillance", () => {
  it("estime la consommation du mois d'après les parties et les séances", async () => {
    const hote = "demo:Lea|sur001";
    const { id } = await creerPartie(hote, { count: 5 });
    await reglerLesBots(id, hote, 3);
    await lancerPartie(id, hote);
    await creerSeance("demo:Noe|sur002", { count: 5, theme: null });

    const s = await chargerLaSurveillance();
    assert.ok(s.consommation.duMois > 0);
    // Le cumul du mois finit aujourd'hui, sur le total.
    assert.equal(s.consommation.cumul.at(-1), s.consommation.duMois);
    assert.ok(s.consommation.cumul.length >= 1 && s.consommation.cumul.length <= 7);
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

  it("lit la version d'une autre copie, et se tait si elle ne répond pas", async () => {
    const serveur = createServer((_, r) => {
      r.writeHead(503, { "content-type": "application/json" });
      r.end(JSON.stringify({ ok: false, version: "9.9.9" }));
    });
    await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
    const { port } = serveur.address() as AddressInfo;
    try {
      assert.equal(await versionDistante(`http://127.0.0.1:${port}/api/sante`), "9.9.9");
    } finally {
      serveur.close();
    }
    assert.equal(await versionDistante(`http://127.0.0.1:${port}/api/sante`, 500), null);
  });

  it("dit l'horaire du cron en clair", () => {
    assert.equal(horaireDuCron("0 4 * * *"), "chaque jour à 4 h UTC");
    assert.equal(horaireDuCron("30 23 * * *"), "chaque jour à 23 h 30 UTC");
    assert.equal(horaireDuCron("0 4 * * 1"), "0 4 * * 1 (UTC)");
  });
});
