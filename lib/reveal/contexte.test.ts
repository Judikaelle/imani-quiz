import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RevealShown } from "@/lib/duel/reveal-script";
import { contextesDuProjecteur, type FaitsDuProjecteur } from "./contexte";

/** Rien de dévoilé : l'état d'ouverture d'une carte. */
function rien(suite: Partial<RevealShown> = {}): RevealShown {
  return {
    question: true, stakeA: false, stakeB: false, bubbleA: false, bubbleB: false,
    answer: false, points: false, timeline: false, chart: false,
    ...suite,
  };
}

/** Troisième question d'un duel ; les deux ont tout juste jusqu'ici, moi devant. */
function faits(suite: Partial<FaitsDuProjecteur> = {}): FaitsDuProjecteur {
  return {
    correctsMien: [true, true, true],
    correctsSien: [true, true, false],
    index: 2,
    justeMien: true,
    justeSien: false,
    certitudeMien: "certain",
    certitudeSien: "low",
    msMien: 4000,
    msSien: 6500,
    avantMien: 20, avantSien: 22,
    apresMien: 34, apresSien: 22,
    changementDeTete: true,
    derniere: false,
    ...suite,
  };
}

describe("contextesDuProjecteur — rien ne se sait avant son chapitre", () => {
  it("cache la justesse tant que le verdict n'est pas tombé", () => {
    const avant = contextesDuProjecteur(faits(), rien());
    assert.equal(avant.mien.juste, null);
    assert.equal(avant.sien.juste, null);
    const apres = contextesDuProjecteur(faits(), rien({ answer: true }));
    assert.equal(apres.mien.juste, true);
    assert.equal(apres.sien.juste, false);
  });

  it("cache chaque certitude jusqu'à son propre dévoilement", () => {
    // « Le pari perdu » montre une annonce avant l'autre : un macaron ne doit
    // pas lire celle qui n'est pas encore retournée.
    const une = contextesDuProjecteur(faits(), rien({ stakeA: true }));
    assert.equal(une.mien.certitude, 4, "certain vaut le rang le plus haut");
    assert.equal(une.mien.certitudeAdverse, -1, "l'annonce d'en face n'est pas retournée");
    const deux = contextesDuProjecteur(faits(), rien({ stakeA: true, stakeB: true }));
    assert.equal(deux.mien.certitudeAdverse, 0);
  });

  it("cache les temps jusqu'à la frise ou au décompte", () => {
    assert.equal(contextesDuProjecteur(faits(), rien()).mien.msReponse, null);
    assert.equal(contextesDuProjecteur(faits(), rien({ timeline: true })).mien.msReponse, 4000);
    assert.equal(contextesDuProjecteur(faits(), rien({ points: true })).mien.msAdverse, 6500);
  });

  it("compte la question en cours dans la série seulement au décompte", () => {
    // Sans cette garde, le macaron « ×3 » paraîtrait pendant que le
    // projecteur écrit encore l'énoncé, et dirait qui a bon.
    assert.equal(contextesDuProjecteur(faits(), rien()).mien.serie, 2, "les deux questions déjà révélées");
    assert.equal(contextesDuProjecteur(faits(), rien({ points: true })).mien.serie, 3, "et celle-ci une fois payée");
  });

  it("garde le classement d'avant tant que les points ne sont pas donnés", () => {
    const avant = contextesDuProjecteur(faits(), rien());
    assert.equal(avant.mien.meneur, false, "j'étais derrière avant cette question");
    assert.equal(avant.sien.meneur, true);
    const apres = contextesDuProjecteur(faits(), rien({ points: true }));
    assert.equal(apres.mien.meneur, true, "les points me font passer devant");
    assert.equal(apres.sien.meneur, false);
  });

  it("n'annonce le changement de tête qu'avec les points qui le causent", () => {
    assert.equal(contextesDuProjecteur(faits(), rien()).mien.changementDeTete, false);
    assert.equal(contextesDuProjecteur(faits(), rien({ points: true })).mien.changementDeTete, true);
  });
});

describe("contextesDuProjecteur — chaque côté voit de sa place", () => {
  it("échange série et série adverse d'une colonne à l'autre", () => {
    const c = contextesDuProjecteur(faits(), rien({ points: true }));
    assert.equal(c.mien.serie, 3);
    assert.equal(c.mien.serieAdverse, 0, "la série d'en face est cassée par une erreur");
    assert.equal(c.sien.serie, 0);
    assert.equal(c.sien.serieAdverse, 3);
  });

  it("échange aussi la justesse et les temps", () => {
    const c = contextesDuProjecteur(faits(), rien({ answer: true, points: true }));
    assert.equal(c.mien.juste, true);
    assert.equal(c.sien.juste, false);
    assert.equal(c.mien.msReponse, 4000);
    assert.equal(c.sien.msReponse, 6500);
  });

  it("les deux ne peuvent pas mener en même temps, sauf à égalité", () => {
    const c = contextesDuProjecteur(faits({ apresMien: 30, apresSien: 30 }), rien({ points: true }));
    assert.equal(c.mien.meneur, true);
    assert.equal(c.sien.meneur, true, "à égalité, personne ne traîne");
  });
});
