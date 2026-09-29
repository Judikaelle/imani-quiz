import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CADENCE_DU_BALAYAGE_MS, cadenceDuBalayage, DUREE_DE_REVELATION_MS } from "@/lib/multi/royale";
import {
  ANNONCE_DEPART_MS,
  ANNONCE_MS,
  arriveeDuProjecteur,
  BARRES_MS,
  cycleDeRoulette,
  ECART_DES_BARRES_MS,
  ecartDuSaut,
  gelDeSortie,
  instantDeResolution,
  ordreDesBarres,
  ordreDesTuiles,
  PAS_DE_LA_ROULETTE_MS,
  pasDeLaRoulette,
  poursuite,
  PROMOTION_MS,
  ROULETTE_MS,
  SALUT_MS,
  salut,
} from "./royale-scene";

describe("la roulette", () => {
  it("garde l'ordre de la question tel qu'il a été montré, et non la bonne réponse en tête", () => {
    const tuiles = ordreDesTuiles(["Sahara", "Antarctique", "Gobi", "Arctique"], "Antarctique", { Antarctique: 7, Sahara: 3 });
    assert.deepEqual(tuiles, ["Sahara", "Antarctique", "Gobi", "Arctique"]);
  });

  it("range par ordre alphabétique quand l'ordre montré manque, pour ne rien trahir", () => {
    const tuiles = ordreDesTuiles(null, "Antarctique", { Sahara: 3, Antarctique: 7, Gobi: 1 });
    assert.deepEqual(tuiles, ["Antarctique", "Gobi", "Sahara"]);
    assert.deepEqual(ordreDesTuiles(null, "Zèbre", { Âne: 1 }), ["Âne", "Zèbre"]);
  });

  it("n'oublie ni la bonne réponse ni une proposition choisie absente de l'ordre montré", () => {
    const tuiles = ordreDesTuiles(["A", "B"], "C", { D: 2 });
    assert.deepEqual(tuiles, ["A", "B", "C", "D"]);
  });

  it("tourne dans le sens des aiguilles d'une montre sur deux colonnes", () => {
    assert.deepEqual(cycleDeRoulette(4), [0, 1, 3, 2]);
    assert.deepEqual(cycleDeRoulette(3), [0, 1, 2]);
    assert.deepEqual(cycleDeRoulette(2), [0, 1]);
    assert.deepEqual(cycleDeRoulette(6), [0, 1, 3, 5, 4, 2]);
    assert.deepEqual(cycleDeRoulette(0), []);
  });

  it("s'arrête TOUJOURS sur la bonne réponse, où qu'elle soit", () => {
    for (const n of [2, 3, 4, 5, 6]) {
      for (let sol = 0; sol < n; sol++) {
        const pas = pasDeLaRoulette(n, sol);
        assert.equal(pas.at(-1)!.tuile, sol, `${n} tuiles, bonne réponse en ${sol}`);
        assert.equal(pas.length, PAS_DE_LA_ROULETTE_MS.length);
      }
    }
  });

  it("ralentit comme une roue qui freine, et tient dans son 1,2 s", () => {
    const ecarts = PAS_DE_LA_ROULETTE_MS.slice(1).map((ms, k) => ms - PAS_DE_LA_ROULETTE_MS[k]);
    for (let k = 1; k < ecarts.length; k++) assert.ok(ecarts[k] >= ecarts[k - 1], "la roue accélère");
    assert.equal(PAS_DE_LA_ROULETTE_MS.at(-1), ROULETTE_MS);
  });

  it("fait pousser la barre de la bonne réponse d'abord, puis les autres par nombre de voix", () => {
    assert.deepEqual(ordreDesBarres(["S", "A", "G", "R"], "A", { A: 7, S: 3, R: 1, G: 0 }), ["A", "S", "R", "G"]);
  });

  it("laisse les barres finir avant la fin de la révélation", () => {
    // Quatre tuiles, 700 ms de pousse chacune après leur départ décalé.
    assert.ok(BARRES_MS + 3 * ECART_DES_BARRES_MS + 700 < DUREE_DE_REVELATION_MS);
  });
});

describe("la poursuite", () => {
  const c = CADENCE_DU_BALAYAGE_MS;

  it("met le projecteur 170 ms à arriver au pas plein, et gèle une sortie 250 ms", () => {
    assert.equal(arriveeDuProjecteur(c), 170);
    assert.equal(gelDeSortie(c), 250);
    assert.equal(arriveeDuProjecteur(c) + gelDeSortie(c), c, "le gel tient dans le pas");
  });

  it("comprime le trajet et le gel quand le pas se comprime", () => {
    const pas = cadenceDuBalayage(50);
    assert.ok(arriveeDuProjecteur(pas) < pas);
    assert.ok(arriveeDuProjecteur(pas) + gelDeSortie(pas) <= pas);
  });

  it("éclaire une figure pendant tout son pas, et la résout quand la lumière l'atteint", () => {
    assert.deepEqual(poursuite(0, 12, c), { nuit: true, eclairee: 0, resolues: 0 });
    assert.deepEqual(poursuite(169, 12, c), { nuit: true, eclairee: 0, resolues: 0 });
    assert.deepEqual(poursuite(170, 12, c), { nuit: true, eclairee: 0, resolues: 1 });
    assert.deepEqual(poursuite(c, 12, c), { nuit: true, eclairee: 1, resolues: 1 });
    assert.deepEqual(poursuite(c + 170, 12, c), { nuit: true, eclairee: 1, resolues: 2 });
    assert.equal(instantDeResolution(1, c), c + 170);
  });

  it("attend, salle allumée, avant le départ du balayage", () => {
    assert.deepEqual(poursuite(-500, 12, c), { nuit: false, eclairee: null, resolues: 0 });
  });

  it("rallume la salle après le dernier pas, tout le monde résolu", () => {
    assert.deepEqual(poursuite(12 * c, 12, c), { nuit: false, eclairee: null, resolues: 12 });
    assert.deepEqual(poursuite(99_999, 12, c), { nuit: false, eclairee: null, resolues: 12 });
  });

  it("ne fait rien sans figure à balayer", () => {
    assert.deepEqual(poursuite(1_000, 0, c), { nuit: false, eclairee: null, resolues: 0 });
  });
});

describe("le salut des survivantes", () => {
  it("ne commence qu'après le dernier pas", () => {
    assert.deepEqual(salut(-1, 9), { cascade: false, annonce: "absente", promue: false });
  });

  it("fait sauter les survivantes en cascade, puis annonce le compte, puis le range", () => {
    assert.equal(salut(200, 9).cascade, true);
    assert.equal(salut(ANNONCE_MS - 1, 9).annonce, "absente");
    assert.equal(salut(ANNONCE_MS, 9).annonce, "au-centre");
    assert.equal(salut(ANNONCE_DEPART_MS, 9).annonce, "au-rangement");
    assert.equal(salut(ANNONCE_DEPART_MS + 480, 9).annonce, "absente");
  });

  it("promeut les figures après l'annonce, et finit dans SALUT_MS", () => {
    assert.equal(salut(PROMOTION_MS - 1, 9).promue, false);
    assert.equal(salut(PROMOTION_MS, 9).promue, true);
    assert.ok(PROMOTION_MS + 550 <= SALUT_MS, "la promotion déborde du salut");
  });

  it("tient la cascade en six cents millisecondes, même à cinquante", () => {
    assert.equal(ecartDuSaut(9), 60);
    assert.ok(49 * ecartDuSaut(50) <= 600);
    assert.equal(salut(150 + 49 * ecartDuSaut(50) + 620, 50).cascade, false);
  });
});
