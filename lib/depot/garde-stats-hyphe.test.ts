import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

/**
 * Tricky Quiz n'écrit plus dans les tables de statistiques de Hyphe.
 *
 * Il envoyait les séances de Pierre dans `quiz_session` et `quiz_attempt`,
 * les tables du quiz de Hyphe, par la base de contenu partagée
 * (lib/stats/envoi.ts, retiré). Les questions passent à Tricky Quiz, dans une
 * base de questions à lui que Hyphe lit seulement
 * (docs/superpowers/specs/2026-11-20-transfert-du-corpus-design.md) : à la
 * bascule, ces écritures seraient parties dans cette base-là, que Hyphe ne
 * lit que pour les questions. Coupé avant la bascule, décidé par Pierre le
 * 20 novembre 2026.
 *
 * Les tables existent encore dans la base de questions — ses migrations sont
 * celles de l'ancienne base de contenu —, et rien n'empêcherait d'y écrire de
 * nouveau. Ce test l'empêche.
 */
const RACINE = join(import.meta.dirname, "..", "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return nom === "node_modules" ? [] : sources(chemin);
    return /\.(ts|tsx)$/.test(nom) && !/\.test\.tsx?$/.test(nom) ? [chemin] : [];
  });
}

const ECRITURE = /\.(insert|update|delete)\(\s*(quizSession|quizAttempt)\s*\)/;

describe("les statistiques de séance de Hyphe", () => {
  it("ne sont plus écrites par Tricky Quiz", () => {
    const fautifs = ["app", "components", "lib", "scripts"]
      .flatMap((d) => sources(join(RACINE, d)))
      .filter((f) => ECRITURE.test(readFileSync(f, "utf8")))
      .map((f) => relative(RACINE, f));
    assert.deepEqual(fautifs, []);
  });

  it("reconnaît une écriture, et laisse passer une lecture", () => {
    // Sans ce contre-exemple, le test du dessus passerait avec un motif qui
    // ne trouve rien.
    assert.ok(ECRITURE.test("db.insert(quizSession).values({ id })"));
    assert.ok(ECRITURE.test("await db\n  .insert(quizAttempt)"));
    assert.ok(!ECRITURE.test("db.select().from(quizSession)"));
  });
});
