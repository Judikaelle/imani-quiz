import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ContexteMacaron } from "./declencheur";
import { type ContextesDuDuel, idUnique, macaronsRendus } from "./macarons";
import type { MacaronDef } from "./reglage";

function ctx(suite: Partial<ContexteMacaron> = {}): ContexteMacaron {
  return {
    serie: 0, serieAdverse: 0, juste: null, justeAdverse: null,
    certitude: -1, certitudeAdverse: -1, msReponse: null, msAdverse: null,
    changementDeTete: false, meneur: false, derniereQuestion: false,
    ...suite,
  };
}

/** Une série de 3 pour moi, de 0 pour l'autre — et c'est moi qui mène. */
const DEUX_COTES: ContextesDuDuel = {
  mien: ctx({ serie: 3, serieAdverse: 0, meneur: true }),
  sien: ctx({ serie: 0, serieAdverse: 3, meneur: false }),
};

function macaron(suite: Partial<MacaronDef> = {}): MacaronDef {
  return {
    id: "essai",
    emoji: "🔥",
    texte: "×{serie}",
    tone: "var(--candy-gold)",
    quand: { variable: "serie", operateur: ">=", valeur: 2 },
    cible: "les-deux",
    apparition: { groupe: 0, delaiMs: 0, animation: "duel-pop" },
    position: { x: 5, y: 25, rotation: -6 },
    ...suite,
  };
}

describe("macaronsRendus — qui se colle, et de quel côté", () => {
  it("ne colle que du côté dont le contexte remplit la condition", () => {
    // « les-deux » évalue chaque colonne séparément : ma série de 3 le
    // mérite, celle d'en face à 0 non.
    const rendus = macaronsRendus([macaron()], DEUX_COTES, 4);
    assert.equal(rendus.length, 1);
    assert.equal(rendus[0].cote, "mien");
    assert.equal(rendus[0].texte, "×3");
  });

  it("« mien » et « sien » ne regardent qu'une colonne", () => {
    const lesDeuxEnSerie: ContextesDuDuel = {
      mien: ctx({ serie: 3, meneur: true }),
      sien: ctx({ serie: 3, meneur: false }),
    };
    assert.deepEqual(macaronsRendus([macaron({ cible: "mien" })], lesDeuxEnSerie, 4).map((m) => m.cote), ["mien"]);
    assert.deepEqual(macaronsRendus([macaron({ cible: "sien" })], lesDeuxEnSerie, 4).map((m) => m.cote), ["sien"]);
    assert.deepEqual(macaronsRendus([macaron()], lesDeuxEnSerie, 4).map((m) => m.cote), ["mien", "sien"]);
  });

  it("« meneur » et « traîne » suivent le classement, pas la colonne", () => {
    const lesDeuxEnSerie: ContextesDuDuel = {
      mien: ctx({ serie: 3, meneur: false }),
      sien: ctx({ serie: 3, meneur: true }),
    };
    assert.deepEqual(macaronsRendus([macaron({ cible: "meneur" })], lesDeuxEnSerie, 4).map((m) => m.cote), ["sien"]);
    assert.deepEqual(macaronsRendus([macaron({ cible: "traine" })], lesDeuxEnSerie, 4).map((m) => m.cote), ["mien"]);
  });

  it("attend son chapitre pour paraître", () => {
    const tard = macaron({ apparition: { groupe: 3, delaiMs: 0, animation: "duel-pop" } });
    assert.equal(macaronsRendus([tard], DEUX_COTES, 2).length, 0, "il ne doit pas devancer son chapitre");
    assert.equal(macaronsRendus([tard], DEUX_COTES, 3).length, 1, "il paraît à son chapitre");
    assert.equal(macaronsRendus([tard], DEUX_COTES, 4).length, 1, "et il reste collé après");
  });

  it("la colonne d'en face est le miroir, pas une copie", () => {
    // Une seule paire de coordonnées à régler dans le Banc ; sans le miroir,
    // un macaron posé à gauche se serait retrouvé à gauche des deux côtés.
    const lesDeux: ContextesDuDuel = { mien: ctx({ serie: 3 }), sien: ctx({ serie: 3 }) };
    const rendus = macaronsRendus([macaron({ position: { x: 8, y: 40, rotation: -6 } })], lesDeux, 4);
    const mien = rendus.find((m) => m.cote === "mien")!;
    const sien = rendus.find((m) => m.cote === "sien")!;
    assert.equal(mien.x, 8);
    assert.equal(sien.x, 92);
    assert.equal(mien.y, sien.y, "la hauteur ne se reflète pas");
    assert.equal(sien.rotation, -mien.rotation, "l'inclinaison se reflète");
  });
});

describe("macaronsRendus — la clé de rendu", () => {
  it("change quand le texte change, pour que l'arrivée se rejoue", () => {
    // C'était la raison d'être de l'ancien `id: serie-${serie}` : une série
    // qui passe de 2 à 3 doit se voir bouger, pas seulement changer de
    // chiffre en silence.
    const deux = macaronsRendus([macaron()], { mien: ctx({ serie: 2 }), sien: ctx() }, 4)[0];
    const trois = macaronsRendus([macaron()], { mien: ctx({ serie: 3 }), sien: ctx() }, 4)[0];
    assert.notEqual(deux.cle, trois.cle);
  });

  it("ne change pas tant que rien ne bouge", () => {
    const a = macaronsRendus([macaron()], DEUX_COTES, 4)[0];
    const b = macaronsRendus([macaron()], DEUX_COTES, 4)[0];
    assert.equal(a.cle, b.cle);
  });

  it("distingue les deux colonnes", () => {
    const lesDeux: ContextesDuDuel = { mien: ctx({ serie: 3 }), sien: ctx({ serie: 3 }) };
    const rendus = macaronsRendus([macaron()], lesDeux, 4);
    assert.equal(new Set(rendus.map((m) => m.cle)).size, 2, "deux macarons identiques se marcheraient dessus");
  });
});

describe("macaronsRendus — le forçage du Banc", () => {
  it("montre un macaron qui ne remplit ni sa condition ni son chapitre", () => {
    // Pour le placer à la souris, il faut le voir — même si la partie
    // fabriquée ne le déclenche pas.
    const tard = macaron({ id: "cible", apparition: { groupe: 4, delaiMs: 0, animation: "duel-pop" } });
    const vide: ContextesDuDuel = { mien: ctx(), sien: ctx() };
    assert.equal(macaronsRendus([tard], vide, 0).length, 0);
    assert.equal(macaronsRendus([tard], vide, 0, (id) => id === "cible").length, 2, "forcé, il paraît des deux côtés");
  });

  it("ne force que celui qu'on lui nomme", () => {
    const vide: ContextesDuDuel = { mien: ctx(), sien: ctx() };
    const rendus = macaronsRendus([macaron({ id: "a" }), macaron({ id: "b" })], vide, 4, (id) => id === "a");
    assert.deepEqual([...new Set(rendus.map((m) => m.id))], ["a"]);
  });
});

describe("un identifiant que le catalogue ne porte pas", () => {
  it("laisse tel quel ce qui est libre", () => {
    assert.equal(idUnique(["serie", "podium"], "eclair"), "eclair");
  });

  it("numérote ce qui est pris", () => {
    // Le cas qui se produit tout seul : « Dupliquer », deux fois, sur le même
    // macaron. Les deux copies portaient le même identifiant.
    assert.equal(idUnique(["serie"], "serie"), "serie-2");
    assert.equal(idUnique(["serie", "serie-2"], "serie"), "serie-3");
  });

  it("repart de la racine plutôt que d'empiler les numéros", () => {
    // Dupliquer une copie : `serie-2-2` serait illisible au troisième tour.
    assert.equal(idUnique(["serie", "serie-2"], "serie-2"), "serie-3");
  });

  it("ne confond pas un identifiant qui finit par un chiffre collé", () => {
    assert.equal(idUnique(["top10"], "top10"), "top10-2");
  });
});
