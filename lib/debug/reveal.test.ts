import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEBUG_REVEAL_MAX, ajuster, assainirReglages, formatsProposes, reglagesAleatoires } from "@/lib/debug/reveal";

/** Un tirage sans hasard : la suite est connue, donc le résultat aussi. */
function alea(valeurs: number[]) {
  let i = 0;
  return () => valeurs[i++ % valeurs.length];
}

describe("parties de debug — tirage", () => {
  it("tire le nombre de questions demandé", () => {
    assert.equal(reglagesAleatoires(5, 15_000, alea([0.5])).length, 5);
  });

  it("ne sort jamais des bornes, même si on lui demande n'importe quoi", () => {
    assert.equal(reglagesAleatoires(0, 15_000, alea([0.5])).length, 1);
    assert.equal(reglagesAleatoires(99, 15_000, alea([0.5])).length, DEBUG_REVEAL_MAX);
  });

  it("tient les temps dans le chrono", () => {
    for (const r of reglagesAleatoires(DEBUG_REVEAL_MAX, 15_000, Math.random)) {
      for (const j of [r.moi, r.lui]) {
        if (j.ms === null) continue;
        assert.ok(j.ms >= 0 && j.ms <= 15_000, `temps hors chrono : ${j.ms}`);
      }
    }
  });

  it("laisse parfois une question sans réponse", () => {
    // 0.01 passe sous le seuil de non-réponse : le joueur sèche.
    const [r] = reglagesAleatoires(1, 15_000, alea([0.01]));
    assert.equal(r.moi.ms, null);
    assert.equal(r.moi.juste, false, "on ne peut pas avoir juste sans répondre");
  });
});

describe("parties de debug — assainissement", () => {
  it("ramène un temps hors chrono dans le chrono", () => {
    const [r] = assainirReglages(
      [{ moi: { juste: true, confiance: "high", ms: -900 }, lui: { juste: true, confiance: "high", ms: 90_000 }, memeErreur: false }],
      15_000,
    );
    assert.equal(r.moi.ms, 0);
    assert.equal(r.lui.ms, 15_000);
  });

  it("refuse d'avoir juste sans avoir répondu", () => {
    const [r] = assainirReglages(
      [{ moi: { juste: true, confiance: "certain", ms: null }, lui: { juste: false, confiance: "low", ms: 1 }, memeErreur: false }],
      15_000,
    );
    assert.equal(r.moi.juste, false);
  });

  it("remplace une certitude inconnue plutôt que de la laisser passer", () => {
    const [r] = assainirReglages(
      // @ts-expect-error — exactement ce qu'un appel direct pourrait envoyer
      [{ moi: { juste: true, confiance: "énorme", ms: 1 }, lui: { juste: true, confiance: "high", ms: 2 }, memeErreur: false }],
      15_000,
    );
    assert.equal(r.moi.confiance, "medium");
  });

  it("ne laisse pas fabriquer une partie interminable", () => {
    const trop = Array.from({ length: 40 }, () => ({
      moi: { juste: true, confiance: "medium" as const, ms: 1 },
      lui: { juste: true, confiance: "medium" as const, ms: 2 },
      memeErreur: false,
    }));
    assert.equal(assainirReglages(trop, 15_000).length, DEBUG_REVEAL_MAX);
  });
});

describe("les formats proposés par le formulaire", () => {
  it("rattrape la longueur du moment quand elle n'est pas un format", () => {
    // Les cas écrits d'avance du Banc font quatre questions : sans ce
    // rattrapage le réglage n'aurait aucun cran allumé, et un réglage qui
    // n'affiche pas ce qu'il vaut est pire qu'un réglage absent.
    assert.deepEqual(formatsProposes(4), [1, 3, 4, 5, 7]);
  });

  it("ne double pas un format déjà proposé", () => {
    assert.deepEqual(formatsProposes(5), [1, 3, 5, 7]);
  });
});

describe("ajuster la longueur d'une partie", () => {
  it("garde ce qui est déjà posé en allongeant", () => {
    const depart = ajuster([], 2, 15_000);
    depart[0].moi.ms = 4321;
    const allonge = ajuster(depart, 4, 15_000);
    assert.equal(allonge.length, 4);
    assert.equal(allonge[0].moi.ms, 4321, "le réglage de la première question s'est perdu");
  });

  it("coupe par la fin en raccourcissant", () => {
    const depart = ajuster([], 4, 15_000);
    depart[0].moi.juste = false;
    assert.equal(ajuster(depart, 1, 15_000).length, 1);
    assert.equal(ajuster(depart, 1, 15_000)[0].moi.juste, false);
  });
});
