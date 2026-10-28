import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encoderFigure, figureTiree, paireDe } from "@/lib/figure/figure";
import { figureDuPresentateur, REPLIQUES, repliqueDu } from "./presentateur";

describe("le présentateur d'une partie", () => {
  it("est le même chez tout le monde : tiré de la graine, et d'elle seule", () => {
    const vide = new Set<string>();
    assert.equal(encoderFigure(figureDuPresentateur("partie-1", vide)), encoderFigure(figureDuPresentateur("partie-1", vide)));
    assert.equal(repliqueDu("partie-1", 3, "lecture"), repliqueDu("partie-1", 3, "lecture"));
  });

  it("change d'une partie à l'autre", () => {
    const vide = new Set<string>();
    const figures = new Set(Array.from({ length: 12 }, (_, i) => encoderFigure(figureDuPresentateur(`partie-${i}`, vide))));
    assert.ok(figures.size >= 10, `${figures.size} figures pour 12 parties`);
  });

  it("ne prend jamais la silhouette de quelqu'un à la table", () => {
    for (let i = 0; i < 40; i++) {
      const graine = `partie-${i}`;
      // La silhouette qu'il aurait eue, donnée à un joueur : il doit en changer.
      const sienne = paireDe(figureDuPresentateur(graine, new Set()));
      const prises = new Set([sienne, paireDe(figureTiree(`joueur:${i}`))]);
      assert.ok(!prises.has(paireDe(figureDuPresentateur(graine, prises))), graine);
    }
  });

  it("dit une réplique de la situation : la lecture, puis l'arrivée des réponses", () => {
    for (let rang = 0; rang < 10; rang++) {
      assert.ok(REPLIQUES.lecture.includes(repliqueDu("p", rang, "lecture")));
      assert.ok(REPLIQUES.reponses.includes(repliqueDu("p", rang, "reponses")));
    }
  });

  it("ne redit jamais à une question la réplique de la précédente, et varie au fil de la partie", () => {
    for (let p = 0; p < 30; p++) {
      for (const situation of ["lecture", "reponses"] as const) {
        const dites = Array.from({ length: 20 }, (_, rang) => repliqueDu(`partie-${p}`, rang, situation));
        dites.slice(1).forEach((r, k) => assert.notEqual(r, dites[k], `partie-${p}, ${situation}, question ${k + 2}`));
        assert.ok(new Set(dites).size >= 4, `partie-${p}, ${situation} : ${new Set(dites).size} répliques sur 20 questions`);
      }
    }
  });
});
