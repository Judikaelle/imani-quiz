import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BORNES } from "@/lib/duel/bornes";
import { CHRONO_ACTUEL } from "@/lib/duel/chrono";
import { lectureDe } from "@/lib/duel/lecture";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import {
  AVANCE_DU_MENEUR_MS,
  DUREE_DE_REVELATION_MS,
  dureeDuBalayage,
  GIGUE_DE_CHARNIERE_MS,
  PASSAGE_D_ENTREE_MS,
  prochainDelaiDeRoyale,
} from "@/lib/multi/royale";
import { plafondDe } from "@/lib/multi/regles";
import type { SessionQuestion } from "@/lib/quiz/queries";
import { DELAI_MAX_MS, delaiApres } from "@/lib/reseau/sondage";
import { PLAFOND_DE_CHARNIERE_MS, PLANCHER_DE_CHARNIERE_MS, delaiDeCharniere } from "@/lib/reseau/charnieres";

/**
 * Le pire délai légitime que `prochainDelaiDeRoyale` puisse rendre, recomposé
 * depuis les vraies fonctions et constantes plutôt que codé en dur — partagé
 * par les deux tests qui suivent pour qu'ils ne puissent pas diverger l'un de
 * l'autre.
 *
 * Le chrono le plus long qu'une CRÉATION accepte, et non le plus long cran
 * proposé aux hôtes. Une version de ce test s'ancrait sur les trente secondes
 * de `TIMER_OPTIONS` en affirmant que rien dans lib/ ne centralisait cette
 * liste ; c'était faux, et la constante manquée est celle-ci — écrite
 * justement parce que « la création est une action serveur », donc une
 * adresse qu'on peut appeler avec n'importe quelle valeur bornée. À trente
 * secondes le pire cas passait de justesse ; dès trente-neuf il rognait, et
 * un client rogné demande trop tôt.
 */
function pireDelaiLegitime(): number {
  const BASE_TIMER_MAX_S = BORNES.chrono.max;

  // Un texte assez long pour saturer lectureDe (le plafond FRAPPE_MAX_MS) —
  // et questionTimerSeconds, s'il recommençait à étirer le chrono sur la
  // longueur : peu importe la valeur exacte de ces plafonds, ce texte est plus
  // long que ce qu'ils peuvent jamais lire sans saturer.
  const question = { question: "x".repeat(20_000), choices: [], image: null } as unknown as SessionQuestion;

  // Les deux chronos, et le plus long des deux : une royale créée avant le
  // déploiement se joue jusqu'au bout avec son chrono étiré, jusqu'à deux fois
  // et demie la base (voir questionTimerSeconds).
  const limitMsPire =
    Math.max(
      questionTimerSeconds(question, { timerSeconds: BASE_TIMER_MAX_S, chronoVersion: null }),
      questionTimerSeconds(question, { timerSeconds: BASE_TIMER_MAX_S, chronoVersion: CHRONO_ACTUEL }),
    ) * 1000;
  // La révélation est réservée devant le balayage par jeu.ts : sans elle dans ce
  // modèle, le pire écoulé serait sous-estimé de sa durée, et ce canari
  // épinglerait un nombre que la production ne peut plus atteindre.
  const elapsedMsPire = -(
    PASSAGE_D_ENTREE_MS +
    DUREE_DE_REVELATION_MS +
    dureeDuBalayage(plafondDe("royale")) +
    lectureDe(question.question)
  );
  // floor(x * GIGUE_DE_CHARNIERE_MS) avec x < 1 atteint au plus GIGUE - 1.
  const gigueMsPire = AVANCE_DU_MENEUR_MS + GIGUE_DE_CHARNIERE_MS - 1;

  return prochainDelaiDeRoyale({ quoi: "question", elapsedMs: elapsedMsPire, limitMs: limitMsPire }, gigueMsPire);
}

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
    // en dur (173 399 ms aujourd'hui, voir la docstring de
    // PLAFOND_DE_CHARNIERE_MS) : c'est le seul filet qui dirait quelque chose
    // si un chrono ou un effectif changeaient. Mais une INÉGALITÉ, avec plus
    // de soixante secondes de marge : elle ne dirait rien d'un pire cas qui
    // monterait sans dépasser le plafond — voir le canari juste en dessous.
    const pire = pireDelaiLegitime();
    assert.ok(
      PLAFOND_DE_CHARNIERE_MS >= pire,
      `le plafond (${PLAFOND_DE_CHARNIERE_MS}) rognerait le pire délai légitime (${pire})`,
    );
  });

  it("canari — le pire délai légitime vaut exactement 179 999 ms aujourd'hui", () => {
    // Le test précédent ne peut rougir que si le pire cas DÉPASSE le plafond
    // (240 000 ms) : une marge de plus de soixante secondes, dans laquelle
    // questionTimerSeconds, plafondDe("royale"), le budget ou le plancher du
    // balayage, son repos, DUREE_DE_REVELATION_MS, PASSAGE_D_ENTREE_MS ou les constantes de frappe
    // peuvent bouger sans qu'aucun test ne le remarque — alors que le chiffre
    // écrit dans la docstring de PLAFOND_DE_CHARNIERE_MS devient faux dès
    // qu'une seule d'entre elles change. Cette égalité-ci est le
    // filet qui manquait : elle rougit sur le premier cran, et c'est ELLE
    // qu'il faut relire — pour recalculer et réécrire la docstring à la
    // main — plutôt que la docstring qu'il faudrait deviner périmée.
    assert.equal(
      pireDelaiLegitime(),
      179_999,
      "le pire délai légitime a changé : recalcule-le et mets à jour la docstring de PLAFOND_DE_CHARNIERE_MS",
    );
  });
});
