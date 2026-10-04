import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Un départ s'écrit à la seconde pleine, jamais tronqué.
 *
 * Les colonnes de départ sont en secondes : `new Date(…)` y perd sa fraction
 * vers le bas, et le départ relu est antidaté jusqu'à 999 ms — le « 3, 2, 1 »
 * et la lecture de l'énoncé raccourcis d'autant, la carte du projecteur
 * entamée avant d'être montrée. `nextWholeSecond` existe pour ça
 * (lib/duel/chrono.ts), et sept écritures s'en passaient.
 *
 * Le saut du projecteur (`skipDuelRevealBeats`) antidate exprès : il n'est pas
 * visé.
 */
const LIB = join(import.meta.dirname, "..");

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return nom.endsWith(".ts") && !nom.includes(".test.") ? [chemin] : [];
  });
}

const TRONQUE = [/questionStartedAt:\s*new Date\(/, /revealStartedAt:\s*new Date\(\)/];

describe("les départs écrits en base", () => {
  it("passent tous par nextWholeSecond", () => {
    const fautifs = sources(LIB).flatMap((f) =>
      readFileSync(f, "utf8")
        .split("\n")
        .flatMap((ligne, i) => (TRONQUE.some((m) => m.test(ligne)) ? [`${f.replace(LIB, "lib")}:${i + 1}`] : [])),
    );
    assert.deepEqual(fautifs, []);
  });

  it("reconnaît la forme tronquée, et laisse passer le saut antidaté exprès", () => {
    assert.ok(TRONQUE.some((m) => m.test("      questionStartedAt: new Date(Date.now() + lecture),")));
    assert.ok(TRONQUE.some((m) => m.test("    .set({ revealIndex: 1, revealStartedAt: new Date() })")));
    assert.ok(!TRONQUE.some((m) => m.test("    .set({ revealStartedAt: new Date(Date.now() - saut) })")));
    assert.ok(!TRONQUE.some((m) => m.test("      questionStartedAt: nextWholeSecond(Date.now() + lecture),")));
  });
});
