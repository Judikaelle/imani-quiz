import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { couchesDeSaignee, estSaignee, SAIGNEE_PAR_DEFAUT, SAIGNEES } from "@/lib/animations";
import { saigneePour } from "@/lib/duel/scoring";
import { etatDeSaignee, GRACE_MS, montantDuTic, perteSurLeScore } from "./saignee-ecran";

describe("ce que la saignée montre", () => {
  it("suit le barème des maquettes : −1 à 3 s, −3 à 9 s, −9 à 18 s, −45 à 45 s", () => {
    assert.equal(etatDeSaignee(3_000).cumul, 1);
    assert.equal(etatDeSaignee(9_000).cumul, 3);
    assert.equal(etatDeSaignee(18_000).cumul, 9);
    assert.equal(etatDeSaignee(27_000).cumul, 18);
    assert.equal(etatDeSaignee(36_000).cumul, 30);
    assert.equal(etatDeSaignee(45_000).cumul, 45);
  });

  it("n'annonce jamais une perte que le score ne retiendra pas", () => {
    for (let t = 0; t <= GRACE_MS; t += 250) assert.equal(etatDeSaignee(t).cumul, saigneePour(t), `à ${t} ms`);
  });

  it("annonce le prochain tic, dont le montant monte d'un point tous les trois tics", () => {
    assert.deepEqual([1, 2, 3, 4, 6, 7, 15].map(montantDuTic), [1, 1, 1, 2, 2, 3, 5]);
    assert.equal(etatDeSaignee(0).prochain, 1);
    assert.equal(etatDeSaignee(8_999).prochain, 1);
    assert.equal(etatDeSaignee(9_000).prochain, 2);
  });

  it("remplit l'anneau en trois secondes, jusqu'au tic suivant", () => {
    assert.equal(etatDeSaignee(0).fraction, 0);
    assert.equal(etatDeSaignee(1_500).fraction, 0.5);
    assert.equal(etatDeSaignee(3_000).fraction, 0);
  });

  it("s'arrête à la grâce : question fermée, plus rien ne coule", () => {
    const fin = etatDeSaignee(GRACE_MS + 10_000);
    assert.equal(fin.fermee, true);
    assert.equal(fin.cumul, 45);
    assert.equal(fin.prochain, null);
    assert.equal(fin.progres, 1);
  });

  it("ne coule pas avant le chrono", () => {
    const avant = etatDeSaignee(-2_000);
    assert.equal(avant.cumul, 0);
    assert.equal(avant.progres, 0);
  });
});

describe("le réglage de la saignée", () => {
  it("recommande le compteur et la vignette là où le score est caché, les pièces là où il se voit", () => {
    assert.equal(SAIGNEE_PAR_DEFAUT, "recommandee");
    assert.deepEqual(couchesDeSaignee("recommandee", false), { badge: true, vignette: true, barre: false, pieces: false });
    assert.deepEqual(couchesDeSaignee("recommandee", true), { badge: false, vignette: false, barre: false, pieces: true });
  });

  it("ne demande jamais des pièces sans score d'où les faire partir", () => {
    for (const { id } of SAIGNEES) assert.equal(couchesDeSaignee(id, false).pieces, false, id);
    assert.equal(couchesDeSaignee("pieces", false).badge, true);
  });

  it("n'ajoute rien au texte seul", () => {
    assert.deepEqual(couchesDeSaignee("texte", true), { badge: false, vignette: false, barre: false, pieces: false });
  });

  it("refuse une valeur inconnue venue du stockage", () => {
    assert.equal(estSaignee("barre"), true);
    assert.equal(estSaignee("flaque"), false);
    assert.equal(estSaignee(null), false);
  });
});

describe("les pièces qui s'envolent du score, à l'Entraînement", () => {
  it("ne font jamais passer le score sous zéro — la saignée se prend sur ce qui est acquis", () => {
    // Une première question laissée filer affichait « −5 pts » : un total que
    // la correction n'aurait jamais retenu (scoreSeance borne la saignée).
    assert.deepEqual(perteSurLeScore(0, etatDeSaignee(15_000)), { perte: 0, pieces: 0 });
    assert.equal(perteSurLeScore(3, etatDeSaignee(15_000)).perte, 3);
  });

  it("font partir une pièce par point réellement perdu au dernier tic", () => {
    // À 9 s, le troisième tic prend 1 point ; à 12 s, le quatrième en prend 2.
    assert.deepEqual(perteSurLeScore(58, etatDeSaignee(9_000)), { perte: 3, pieces: 1 });
    assert.deepEqual(perteSurLeScore(58, etatDeSaignee(12_000)), { perte: 5, pieces: 2 });
    // Il ne restait qu'un point : une seule pièce part, pas deux.
    assert.deepEqual(perteSurLeScore(4, etatDeSaignee(12_000)), { perte: 4, pieces: 1 });
  });

  it("ne fait rien hors de la saignée", () => {
    assert.deepEqual(perteSurLeScore(58, null), { perte: 0, pieces: 0 });
  });
});
