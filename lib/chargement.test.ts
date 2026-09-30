import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { APPARITION_MS, finDeLAttente, RELAIS_MS, reprendLAttente, VOILE_DE_SORTIE } from "./chargement";

describe("une attente qui passe d'un écran à l'autre", () => {
  it("reprend l'attente en cours quand un écran d'attente en remplace un autre", () => {
    // LE MOT REPARTAIT DE ZÉRO À MI-CHEMIN. Le chargement de la route
    // (loading.tsx) cède la place à celui de la page, qui attend encore sa
    // première réponse : deux éléments, deux animations — les lettres
    // retombaient, et le mot disparaissait un quart de seconde avant.
    assert.equal(reprendLAttente({ montes: 1, finPrecedenteMs: null, maintenantMs: 5_000 }), true);
    assert.equal(reprendLAttente({ montes: 0, finPrecedenteMs: 5_000, maintenantMs: 5_000 }), true);
    assert.equal(reprendLAttente({ montes: 0, finPrecedenteMs: 5_000, maintenantMs: 5_000 + RELAIS_MS }), true);
  });

  it("en commence une nouvelle passé le relais", () => {
    assert.equal(reprendLAttente({ montes: 0, finPrecedenteMs: 5_000, maintenantMs: 5_001 + RELAIS_MS }), false);
    assert.equal(reprendLAttente({ montes: 0, finPrecedenteMs: null, maintenantMs: 5_000 }), false);
  });
});

describe("la fin d'une attente", () => {
  it("passe sous un voile quand l'attente s'est vue", () => {
    // La fin était une coupe franche : le mot disparaissait, l'écran arrivait
    // d'un bloc, parfois en deux temps.
    assert.equal(finDeLAttente(APPARITION_MS, false), "voile");
    assert.equal(finDeLAttente(4_000, false), "voile");
  });

  it("coupe sans rien montrer quand l'attente n'a pas eu le temps de paraître", () => {
    // Un chargement court ne produit rien à l'écran : lui ajouter un voile
    // d'une seconde ferait attendre pour rien.
    assert.equal(finDeLAttente(APPARITION_MS - 1, false), "coupe");
    assert.equal(finDeLAttente(0, false), "coupe");
  });

  it("coupe sans voile quand le mouvement est réduit", () => {
    assert.equal(finDeLAttente(4_000, true), "coupe");
  });

  it("tient le voile sous la seconde, et bascule l'écran quand il couvre tout", () => {
    const { couvreMs, tientMs, decouvreMs } = VOILE_DE_SORTIE;
    assert.ok(couvreMs + tientMs + decouvreMs <= 1_000, "le voile de sortie dépasse la seconde promise");
    assert.ok(tientMs > 0, "sans temps tenu, l'écran basculerait sous un voile qui repart déjà");
  });
});

describe("le retard d'apparition, écrit deux fois", () => {
  it("est le même dans la feuille de style et ici", () => {
    // `.duel-load` n'apparaît qu'au bout d'un quart de seconde : c'est ce qui
    // décide si l'attente s'est vue. Les deux valeurs ne doivent pas dériver.
    const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
    const regle = /\.duel-load\s*\{[^}]*animation:\s*duel-load-appear\s+[\d.]+m?s\s+[\w-]+\s+([\d.]+)(m?s)/.exec(css);
    assert.ok(regle, "la règle .duel-load est introuvable");
    const ms = regle[2] === "s" ? Number(regle[1]) * 1_000 : Number(regle[1]);
    assert.equal(ms, APPARITION_MS);
  });
});
