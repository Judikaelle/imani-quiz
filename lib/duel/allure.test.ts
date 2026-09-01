import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { ALLURES, allureDe, avancementSelon } from "@/lib/duel/allure";

describe("le tirage des allures", () => {
  it("donne toujours la même allure à la même graine", () => {
    // Le projecteur tourne sur deux écrans et se rejoue : un tirage au hasard
    // donnerait deux courses différentes aux deux joueurs, et une autre à
    // chaque retour en arrière.
    assert.equal(allureDe("q42|a"), allureDe("q42|a"));
  });

  it("sépare les deux couloirs d'une même question", () => {
    // Pas une garantie sur chaque graine : il n'y a que cinq allures, et deux
    // couloirs peuvent tirer la même. Mais elles ne peuvent pas être liées par
    // construction, sinon toutes les courses seraient symétriques.
    const paires = ["q1", "q2", "q3", "q4", "q5", "q6"].map((q) => [allureDe(`${q}|a`), allureDe(`${q}|b`)]);
    assert.ok(
      paires.some(([a, b]) => a !== b),
      "les deux couloirs tirent toujours la même allure",
    );
  });

  it("les emploie toutes, plutôt que d'en privilégier une", () => {
    const vues = new Set(Array.from({ length: 300 }, (_, i) => allureDe(`q${i}`)));
    assert.equal(vues.size, ALLURES.length, "une allure n'est jamais tirée");
  });
});

describe("l'avancement d'un coureur", () => {
  it("part de zéro et arrive à un", () => {
    for (const allure of ALLURES) {
      assert.equal(avancementSelon(allure, 0), 0, allure);
      assert.equal(avancementSelon(allure, 1), 1, allure);
    }
  });

  it("ne recule jamais", () => {
    // Un coureur qui recule, c'est un chrono qui redescend : la course dirait
    // que le joueur a répondu plus tôt qu'une image auparavant.
    for (const allure of ALLURES) {
      let precedent = -1;
      for (let t = 0; t <= 1.0001; t += 0.005) {
        const p = avancementSelon(allure, t);
        assert.ok(p >= precedent, `${allure} recule à t=${t.toFixed(3)}`);
        precedent = p;
      }
    }
  });

  it("reste dans les bornes, même hors du temps de course", () => {
    for (const allure of ALLURES) {
      assert.equal(avancementSelon(allure, -3), 0, allure);
      assert.equal(avancementSelon(allure, 12), 1, allure);
    }
  });

  it("ne court pas à vitesse constante — c'est tout l'objet", () => {
    // Une allure linéaire ne ferait jamais changer le meneur, et la course
    // n'aurait plus rien à raconter.
    for (const allure of ALLURES) {
      const ecart = Math.max(...[0.2, 0.4, 0.6, 0.8].map((t) => Math.abs(avancementSelon(allure, t) - t)));
      assert.ok(ecart > 0.05, `${allure} avance presque linéairement (écart ${ecart.toFixed(3)})`);
    }
  });
});
