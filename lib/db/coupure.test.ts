import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { type DrizzleDb, getDb } from "./client";

/** Un faux Turso qui raccroche au nez des premières requêtes : la panne du 19 décembre 2026. */
describe("une connexion coupée par la base", () => {
  let serveur: Server;
  let db: DrizzleDb;
  let recues = 0;
  let coupures = 0;
  const avant = process.env.TURSO_DATABASE_URL;

  before(async () => {
    serveur = createServer((requete, reponse) => {
      recues++;
      if (recues <= coupures) return void requete.socket.destroy();
      const ok = { type: "ok", response: { type: "execute", result: { cols: [{ name: "n" }], rows: [[{ type: "integer", value: "7" }]], affected_row_count: 0, last_insert_rowid: null } } };
      reponse.setHeader("content-type", "application/json");
      reponse.end(JSON.stringify({ baton: null, base_url: null, results: [ok, { type: "ok", response: { type: "close" } }] }));
    });
    await new Promise<void>((pret) => serveur.listen(0, "127.0.0.1", pret));
    process.env.TURSO_DATABASE_URL = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
    db = getDb();
  });
  beforeEach(() => void (recues = 0));
  after(() => {
    if (avant === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = avant;
    serveur.closeAllConnections();
    serveur.close();
  });

  it("relance une lecture, et la page a sa réponse", async () => {
    coupures = 1;
    assert.deepEqual(await db.all(sql`select 7 as n`), [{ n: 7 }]);
    assert.equal(recues, 2);
  });

  it("ne relance qu'une fois : une base vraiment tombée se voit", async () => {
    coupures = 9;
    await assert.rejects(db.all(sql`select 7 as n`));
    assert.equal(recues, 2);
  });

  it("ne rejoue jamais une écriture, qui a pu passer avant la coupure", async () => {
    coupures = 1;
    await assert.rejects(db.run(sql`insert into t values (1)`));
    assert.equal(recues, 1);
  });
});
