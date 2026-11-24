import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { LOTS_D_ASTUCES } from "./index";

/**
 * Un lot rendu que Debug › Astuces ne connaît pas attendrait une relecture que
 * personne ne pourrait faire, et le script d'application ne le trouverait pas.
 */
describe("les lots d'astuces rendus", () => {
  it("sont tous connus de Debug › Astuces", () => {
    const fichiers = readdirSync(join("lib", "corpus", "astuces"))
      .map((f) => /^lot-(\d+)\.json$/.exec(f)?.[1])
      .filter((n): n is string => Boolean(n))
      .map(Number)
      .sort((a, b) => a - b);
    assert.deepEqual(
      LOTS_D_ASTUCES.map((l) => l.numero),
      fichiers,
    );
  });

  it("ne portent jamais deux fois la même question", () => {
    const vues = new Map<string, number>();
    for (const l of LOTS_D_ASTUCES) {
      for (const e of l.entrees) {
        assert.equal(vues.get(e.id), undefined, `${e.id} est dans le lot ${vues.get(e.id)} et dans le lot ${l.numero}`);
        vues.set(e.id, l.numero);
      }
    }
  });
});
