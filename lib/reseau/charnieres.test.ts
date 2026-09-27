import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lectureDe } from "@/lib/duel/lecture";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { AVANCE_DU_MENEUR_MS, GIGUE_DE_CHARNIERE_MS, dureeDuBalayage, prochainDelaiDeRoyale } from "@/lib/multi/royale";
import { plafondDe } from "@/lib/multi/regles";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { DELAI_MAX_MS, delaiApres } from "@/lib/reseau/sondage";
import { PLAFOND_DE_CHARNIERE_MS, PLANCHER_DE_CHARNIERE_MS, delaiDeCharniere } from "@/lib/reseau/charnieres";

describe("delaiDeCharniere", () => {
  it("passe au repli exponentiel sur un échec réseau, sans consulter l'appelant", () => {
    let appels = 0;
    const delai = delaiDeCharniere(2, null, () => {
      appels++;
      return 999;
    });
    assert.equal(delai, delaiApres(2));
    assert.equal(appels, 0, "un échec réseau ne regarde jamais le délai de charnière proposé");
  });

  it("laisse passer un délai légitime tel quel", () => {
    assert.equal(delaiDeCharniere(0, null, () => 5_000), 5_000);
  });

  it("transmet le reçu et le compte d'échecs à l'appelant", () => {
    const vus: Array<{ recu: unknown; echecs: number }> = [];
    delaiDeCharniere(0, { tour: 7 }, (recu, echecs) => {
      vus.push({ recu, echecs });
      return 1_000;
    });
    assert.deepEqual(vus, [{ recu: { tour: 7 }, echecs: 0 }]);
  });

  it("remplace un délai NaN par DELAI_MAX_MS — jamais un rythme qui se confond avec l'ordinaire", () => {
    // Une résolution porte elapsedMs, un « pas encore » n'en porte pas : une
    // soustraction sur le mauvais champ rend NaN, et c'est exactement ce
    // qu'un appelant réel peut produire une fois branché à l'étape 3.
    assert.equal(delaiDeCharniere(0, null, () => NaN), DELAI_MAX_MS);
  });

  it("remplace un délai infini par DELAI_MAX_MS", () => {
    assert.equal(delaiDeCharniere(0, null, () => Infinity), DELAI_MAX_MS);
    assert.equal(delaiDeCharniere(0, null, () => -Infinity), DELAI_MAX_MS);
  });

  it("remonte un délai négatif au plancher, plutôt que de marteler à 1 ms", () => {
    assert.equal(delaiDeCharniere(0, null, () => -50), PLANCHER_DE_CHARNIERE_MS);
  });

  it("plafonne un délai énorme mais fini — l'écran ne doit pas geler pour toujours", () => {
    // De l'ordre de ce que rendrait une confusion secondes/millisecondes sur
    // questionStartedAt : fini, donc invisible à Number.isFinite seul.
    assert.equal(delaiDeCharniere(0, null, () => 1.7e12), PLAFOND_DE_CHARNIERE_MS);
  });

  it("garde le plafond au-dessus du pire délai que prochainDelaiDeRoyale puisse rendre", () => {
    // Recomposé à partir des vraies fonctions et constantes plutôt que codé
    // en dur (98 700 ms aujourd'hui, voir la docstring de
    // PLAFOND_DE_CHARNIERE_MS) : c'est le seul filet qui dirait quelque chose
    // si un chrono ou un effectif changeaient — porter les crans à 45 s, par
    // exemple, pousserait le pire cas au-delà du plafond actuel sans que rien
    // d'autre ne le remarque.

    // Le plus long créneau proposé aux hôtes aujourd'hui (TIMER_OPTIONS,
    // components/multi/multi-create-join.tsx et multi-match-create-join.tsx).
    // Rien dans lib/ ne centralise cette liste : ce nombre-ci ne suit donc
    // PAS automatiquement un changement de l'UI, seulement un changement de
    // MAX_TIMER_FACTOR ou d'effectif, qui eux sont lus depuis leurs vraies
    // fonctions ci-dessous.
    const BASE_TIMER_MAX_S = 30;

    // Un texte assez long pour saturer à la fois questionTimerSeconds (le
    // facteur MAX_TIMER_FACTOR) et lectureDe (le plafond FRAPPE_MAX_MS) —
    // peu importe la valeur exacte de ces plafonds : ce texte est plus long
    // que ce qu'ils peuvent jamais lire sans saturer.
    const question = { question: "x".repeat(20_000), choices: [], image: null } as unknown as SessionQuestion;

    const limitMsPire = questionTimerSeconds(question, BASE_TIMER_MAX_S) * 1000;
    const elapsedMsPire = -(dureeDuBalayage(plafondDe("royale")) + lectureDe(question.question));
    // floor(x * GIGUE_DE_CHARNIERE_MS) avec x < 1 atteint au plus GIGUE - 1.
    const gigueMsPire = AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS - 1;

    const pire = prochainDelaiDeRoyale({ quoi: "question", elapsedMs: elapsedMsPire, limitMs: limitMsPire }, gigueMsPire);

    assert.ok(
      PLAFOND_DE_CHARNIERE_MS >= pire,
      `le plafond (${PLAFOND_DE_CHARNIERE_MS}) rognerait le pire délai légitime (${pire})`,
    );
  });
});
