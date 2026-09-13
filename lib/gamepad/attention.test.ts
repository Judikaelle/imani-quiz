import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { type Appuis, AUCUN_APPUI, doitAgir, frontsMontants } from "@/lib/gamepad/attention";

const appuis = (p: Partial<Appuis> = {}): Appuis => ({ ...AUCUN_APPUI, ...p });

describe("quand la manette pilote cette page", () => {
  it("quand on la regarde et qu'elle a la main", () => {
    assert.equal(doitAgir({ focus: true, visible: true }), true);
  });

  it("pas quand une autre application a pris le dessus", () => {
    // Le cas qui a motivé tout ceci : la fenêtre reste visible à côté du jeu
    // qu'on joue, mais elle n'a plus la main. C'est `hasFocus` qui le dit, et
    // lui seul — la visibilité, elle, vaut toujours « visible ».
    assert.equal(doitAgir({ focus: false, visible: true }), false);
  });

  it("pas quand l'onglet est passé derrière", () => {
    assert.equal(doitAgir({ focus: true, visible: false }), false);
  });
});

describe("les fronts montants", () => {
  it("comptent une pression, une seule fois", () => {
    assert.deepEqual(frontsMontants(AUCUN_APPUI, appuis({ a: true }), true), appuis({ a: true }));
    assert.deepEqual(frontsMontants(appuis({ a: true }), appuis({ a: true }), true), AUCUN_APPUI);
  });

  it("n'en comptent aucun quand la page n'a pas la main", () => {
    assert.deepEqual(frontsMontants(AUCUN_APPUI, appuis({ a: true, b: true, start: true }), false), AUCUN_APPUI);
  });

  it("ne rattrapent pas au retour une touche restée enfoncée ailleurs", () => {
    // Le piège de ce correctif. On tient A en jouant à autre chose : rien ne
    // doit partir. On revient sur l'onglet, A toujours tenu : rien non plus,
    // parce que le repère a suivi pendant l'absence. Sinon on aurait juste
    // décalé le déclenchement d'une seconde.
    let repere = AUCUN_APPUI;

    const ailleurs = appuis({ a: true });
    assert.deepEqual(frontsMontants(repere, ailleurs, false), AUCUN_APPUI, "rien pendant l'absence");
    repere = ailleurs;

    assert.deepEqual(frontsMontants(repere, ailleurs, true), AUCUN_APPUI, "ni au retour, touche encore tenue");
    repere = ailleurs;

    // Relâcher puis appuyer de nouveau, en revanche, compte.
    assert.deepEqual(frontsMontants(repere, AUCUN_APPUI, true), AUCUN_APPUI);
    repere = AUCUN_APPUI;
    assert.deepEqual(frontsMontants(repere, appuis({ a: true }), true), appuis({ a: true }), "une vraie pression compte");
  });

  it("traitent les trois touches séparément", () => {
    const avant = appuis({ a: true, start: true });
    const apres = appuis({ a: true, b: true });
    assert.deepEqual(frontsMontants(avant, apres, true), appuis({ b: true }));
  });
});
