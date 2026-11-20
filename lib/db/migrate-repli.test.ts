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

/**
 * Les deux scripts de migration, lancés contre une base distante qu'ils ne
 * doivent pas toucher.
 *
 * `.invalid` ne se résout jamais : sans la garde, le script part migrer, et
 * échoue sur le réseau avec un autre message — c'est ce qui rend ce test
 * capable d'échouer.
 */
describe("une migration vers la base de Hyphe", () => {
  const lancer = (script: string, env: Record<string, string>) =>
    spawnSync(process.execPath, ["--import", "tsx", script], { encoding: "utf8", env: { ...process.env, ...env } });

  it("npm run db:migrate refuse de retomber sur une base de contenu distante", () => {
    const r = lancer("lib/db/migrate-duel.ts", { TURSO_DATABASE_URL: "libsql://contenu.invalid", TURSO_DUEL_DATABASE_URL: "" });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /TURSO_DUEL_DATABASE_URL n'est pas déclarée, et la base de contenu est distante/);
    assert.doesNotMatch(r.stdout, /DISTANTE/, "le script a annoncé sa cible : il était parti migrer");
  });

  it("npm run db:migrate:content refuse toute base distante qui n'est pas la base de questions de Tricky Quiz", () => {
    // La règle était « toute base distante » ; depuis le 20 novembre 2026, la
    // base de questions de Tricky Quiz se migre d'ici, nommément
    // (exigerUneBaseDeQuestionsDeTricky). Celle de Hyphe — ou n'importe quelle
    // autre — reste refusée, et avant d'avoir rien annoncé ni touché.
    const r = lancer("lib/db/migrate.ts", { TURSO_DATABASE_URL: "libsql://contenu.invalid" });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /refusé sur libsql:\/\/contenu\.invalid/);
    assert.match(r.stderr, /Seules les bases de questions de Tricky Quiz/);
    assert.doesNotMatch(r.stdout, /DISTANTE/, "le script a annoncé sa cible : il était parti migrer");
  });
});
