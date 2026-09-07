import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";

/**
 * Le démarrage d'un nouveau venu, tel que le README le décrit.
 *
 * Il n'y déclare qu'une base — un fichier SQLite — et le jeu retombe dessus
 * faute de base de jeu séparée (voir fallback.test.ts). Encore faut-il que
 * la migration retombe au même endroit : sinon `npm run db:migrate` échoue
 * sur la première commande du guide, ou pire, migre autre chose que ce que
 * l'application lira.
 *
 * Le script est lancé pour de vrai, dans son propre processus : c'est la
 * commande du README qu'on vérifie, pas une fonction qui lui ressemble.
 */
describe("npm run db:migrate sans base de jeu séparée", () => {
  it("migre la base de contenu, celle sur laquelle le jeu retombe", async () => {
    const url = `file:${join(mkdtempSync(join(tmpdir(), "tricky-quiz-migrate-")), "tout.db")}`;
    const lancement = spawnSync(process.execPath, ["--import", "tsx", "lib/db/migrate-duel.ts"], {
      encoding: "utf8",
      env: { ...process.env, TURSO_DATABASE_URL: url, TURSO_DUEL_DATABASE_URL: "" },
    });
    assert.equal(lancement.status, 0, `la migration a échoué :\n${lancement.stderr}`);

    const base = createClient({ url });
    const tables = await base.execute("select name from sqlite_master where type = 'table'");
    base.close();
    const noms = tables.rows.map((r) => String(r.name));
    for (const attendue of ["duel_session", "duel_answer", "solo_session"]) {
      assert.ok(noms.includes(attendue), `${attendue} manque : ${noms.join(", ")}`);
    }
  });
});
