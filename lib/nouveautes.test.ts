import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CHANGELOG } from "./changelog";
import { NOUVEAUTES, OUVERTURE_AU_PUBLIC } from "./nouveautes";

describe("les Nouveautés des joueurs", () => {
  it("chaque jour où une livraison a parlé aux joueurs a ses Nouveautés", () => {
    const jours = new Set(NOUVEAUTES.map((j) => j.date));
    const oublies = CHANGELOG.filter((r) => r.date >= OUVERTURE_AU_PUBLIC && r.entries.some((e) => !e.coulisses) && !jours.has(r.date)).map(
      (r) => `${r.version} (${r.date})`,
    );
    assert.deepEqual(oublies, [], "écrire leur ligne dans lib/nouveautes.ts");
  });

  it("les jours vont du plus récent au plus ancien, sans doublon ni jour vide", () => {
    const dates = NOUVEAUTES.map((j) => j.date);
    assert.deepEqual(dates, [...new Set(dates)].sort().reverse());
    assert.ok(NOUVEAUTES.every((j) => j.nouveautes.length > 0));
  });

  it("chaque ligne se lit d'un coup d'œil, dans chaque langue", () => {
    for (const n of NOUVEAUTES.flatMap((j) => j.nouveautes)) {
      for (const texte of [n.fr, n.en, n.es]) {
        assert.ok(texte.trim().length > 0 && texte.replaceAll("**", "").length <= 140, texte);
        assert.equal(texte.split("**").length % 2, 1, `gras mal fermé : ${texte}`);
        assert.doesNotMatch(texte, /\bv?\d+\.\d+\.\d+\b/, `pas de version : ${texte}`);
      }
    }
  });
});
