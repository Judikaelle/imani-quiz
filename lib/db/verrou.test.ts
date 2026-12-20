import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { sql } from "drizzle-orm";
import { getDb } from "./client";

/** Un autre processus tient le fichier une demi-seconde, comme un parcours qui lit la base du serveur (20 décembre 2026). */
const VOISIN = `
  const { createClient } = require("@libsql/client");
  (async () => {
    const base = createClient({ url: process.env.TURSO_DATABASE_URL });
    await base.execute("create table t (n)");
    await base.execute("begin exclusive");
    await base.execute("insert into t values (7)");
    console.log("tenu");
    setTimeout(() => base.execute("commit"), 500);
  })();`;

it("une base locale verrouillée par un autre processus fait attendre, pas échouer", async (t) => {
  const dossier = mkdtempSync(join(tmpdir(), "tq-verrou-"));
  const avant = process.env.TURSO_DATABASE_URL;
  process.env.TURSO_DATABASE_URL = `file:${join(dossier, "base.db")}`;
  t.after(() => {
    if (avant === undefined) delete process.env.TURSO_DATABASE_URL;
    else process.env.TURSO_DATABASE_URL = avant;
    rmSync(dossier, { recursive: true, force: true });
  });
  const voisin = spawn(process.execPath, ["-e", VOISIN], { stdio: ["ignore", "pipe", "inherit"] });
  await once(voisin.stdout, "data");
  assert.deepEqual(await getDb().all(sql`select n from t`), [{ n: 7 }]);
  if (voisin.exitCode === null) await once(voisin, "exit");
});
