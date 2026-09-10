import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ContexteMacaron, evaluerDeclencheur, phraseDuDeclencheur, remplirTexte, valeurDe } from "./declencheur";

/** Un contexte neutre : rien n'est encore dévoilé, personne ne mène. */
function ctx(suite: Partial<ContexteMacaron> = {}): ContexteMacaron {
  return {
    serie: 0,
    serieAdverse: 0,
    juste: null,
    justeAdverse: null,
    certitude: -1,
    certitudeAdverse: -1,
    msReponse: null,
    msAdverse: null,
    changementDeTete: false,
    meneur: false,
    derniereQuestion: false,
    ...suite,
  };
}

describe("valeurDe — ce qu'un macaron lit du duel", () => {
  it("rend les compteurs tels quels", () => {
    assert.equal(valeurDe("serie", ctx({ serie: 3 })), 3);
    assert.equal(valeurDe("serieAdverse", ctx({ serieAdverse: 1 })), 1);
    assert.equal(valeurDe("certitude", ctx({ certitude: 4 })), 4);
  });

  it("calcule l'écart de temps en valeur absolue, quel que soit le plus rapide", () => {
    assert.equal(valeurDe("ecartTempsMs", ctx({ msReponse: 4000, msAdverse: 4300 })), 300);
    assert.equal(valeurDe("ecartTempsMs", ctx({ msReponse: 4300, msAdverse: 4000 })), 300);
  });

  it("rend null quand la question ne se pose pas", () => {
    // Un côté n'a pas répondu, ou le projecteur n'a pas encore dévoilé les
    // temps : il n'y a pas d'écart, et surtout pas un écart de zéro.
    assert.equal(valeurDe("ecartTempsMs", ctx({ msReponse: 4000, msAdverse: null })), null);
    assert.equal(valeurDe("ecartCertitude", ctx({ certitude: 3, certitudeAdverse: -1 })), null);
  });

  it("déduit « les deux se trompent » et « les deux ont juste »", () => {
    assert.equal(valeurDe("toutFaux", ctx({ juste: false, justeAdverse: false })), true);
    assert.equal(valeurDe("toutFaux", ctx({ juste: false, justeAdverse: true })), false);
    assert.equal(valeurDe("toutJuste", ctx({ juste: true, justeAdverse: true })), true);
    // Rien n'est dévoilé : ni l'un ni l'autre n'est vrai, et surtout pas
    // « les deux se trompent » par défaut.
    assert.equal(valeurDe("toutFaux", ctx()), false);
    assert.equal(valeurDe("toutJuste", ctx()), false);
  });

  it("déduit le pari perdu d'une annonce haute démentie", () => {
    assert.equal(valeurDe("pariPerdu", ctx({ certitude: 4, juste: false })), true);
    assert.equal(valeurDe("pariPerdu", ctx({ certitude: 3, juste: false })), true);
    // S'avancer et avoir raison n'est pas un pari perdu.
    assert.equal(valeurDe("pariPerdu", ctx({ certitude: 4, juste: true })), false);
    // Se tromper sans s'être avancé non plus : c'est le pari qui fait la chute.
    assert.equal(valeurDe("pariPerdu", ctx({ certitude: 1, juste: false })), false);
  });
});

describe("evaluerDeclencheur", () => {
  it("compare avec l'opérateur demandé", () => {
    const c = ctx({ serie: 3 });
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: ">=", valeur: 3 }, c), true);
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: ">=", valeur: 4 }, c), false);
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: "<=", valeur: 3 }, c), true);
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: "==", valeur: 3 }, c), true);
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: "==", valeur: 2 }, c), false);
  });

  it("« vrai » lit un oui/non sans qu'on ait à écrire « == 1 »", () => {
    assert.equal(evaluerDeclencheur({ variable: "toutFaux", operateur: "vrai" }, ctx({ juste: false, justeAdverse: false })), true);
    assert.equal(evaluerDeclencheur({ variable: "toutFaux", operateur: "vrai" }, ctx()), false);
  });

  it("une condition invérifiable est fausse, jamais vraie par défaut", () => {
    // Le macaron « au buzzer » ne doit pas se coller quand personne n'a
    // répondu : sans réponse, il n'y a pas d'écart de zéro milliseconde.
    const jamaisRepondu = ctx({ msReponse: null, msAdverse: null });
    assert.equal(evaluerDeclencheur({ variable: "ecartTempsMs", operateur: "<=", valeur: 300 }, jamaisRepondu), false);
  });

  it("refuse une comparaison sans valeur", () => {
    assert.equal(evaluerDeclencheur({ variable: "serie", operateur: ">=" }, ctx({ serie: 9 })), false);
  });
});

describe("remplirTexte", () => {
  it("remplace les gabarits par ce que vaut le duel", () => {
    const c = ctx({ serie: 4, serieAdverse: 1, msReponse: 4000, msAdverse: 4250 });
    assert.equal(remplirTexte("×{serie}", c), "×4");
    assert.equal(remplirTexte("{serie} contre {serieAdverse}", c), "4 contre 1");
    assert.equal(remplirTexte("+{ecart}", c), "+0.3 s");
  });

  it("dit l'absence plutôt que d'écrire un chiffre faux", () => {
    assert.equal(remplirTexte("{ecart}", ctx()), "—");
  });

  it("laisse un gabarit inconnu visible", () => {
    // Visible donc corrigible : vidé en silence, on chercherait longtemps.
    assert.equal(remplirTexte("{inconnu}", ctx()), "{inconnu}");
  });
});

describe("phraseDuDeclencheur", () => {
  it("dit la condition en français sous le constructeur du Banc", () => {
    assert.equal(
      phraseDuDeclencheur({ variable: "serie", operateur: ">=", valeur: 3 }),
      "quand la série de ce joueur atteint 3",
    );
    assert.equal(
      phraseDuDeclencheur({ variable: "ecartTempsMs", operateur: "<=", valeur: 300 }),
      "quand l'écart de temps ne dépasse pas 300 ms",
    );
    assert.equal(phraseDuDeclencheur({ variable: "toutFaux", operateur: "vrai" }), "quand les deux se trompent");
  });
});
