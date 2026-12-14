import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { enregistrerErreur } from "@/lib/erreurs/journal";
import { creerPartie, lancerPartie, reglerLesBots } from "@/lib/multi/salle";
import { creerSeance } from "@/lib/solo/queries";
import { createServer } from "node:http";
import { sql } from "drizzle-orm";
import { getDuelDb } from "@/lib/duel/db";
import type { AddressInfo } from "node:net";
import { chargerLaSurveillance, horaireDuCron, versionDistante } from "./donnees";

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
    // Les mêmes, sur 7 et 30 jours : deux personnes sans compte, une partie, une séance — et pas de royale.
    assert.deepEqual(
      s.periodes.map((p) => [p.jours, p.joueurs, p.invites, p.classique, p.royale, p.seances]),
      [
        [7, 2, 2, 1, 0, 1],
        [30, 2, 2, 1, 0, 1],
      ],
    );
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

  it("sépare les 7 derniers jours des 30", async () => {
    // Une séance de Tony, compte nommé, il y a dix jours : hors de la semaine, dans le mois.
    await getDuelDb().run(
      sql`insert into solo_session (id, username, question_ids, created_at) values ('sur-tony', 'tony', '["x"]', unixepoch() - 10 * 86400)`,
    );
    const s = await chargerLaSurveillance();
    assert.deepEqual(
      s.periodes.map((p) => [p.jours, p.joueurs, p.invites, p.seances]),
      [
        [7, 2, 2, 1],
        [30, 3, 2, 2],
      ],
    );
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
