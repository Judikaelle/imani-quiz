import assert from "node:assert/strict";
import test from "node:test";
import { lirePartieEnCours, setPartieEnCours, statutEnJeu } from "./partie";

// L'import est hissé au-dessus, mais le module ne touche à `window` qu'à
// l'écriture : poser le double ici suffit.
const ecoutes: string[] = [];
(globalThis as { window?: unknown }).window = {
  dispatchEvent: (e: { type: string }) => {
    ecoutes.push(e.type);
    return true;
  },
  addEventListener: () => {},
  removeEventListener: () => {},
};
(globalThis as { Event?: unknown }).Event ??= class {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};


test("statutEnJeu : seuls le salon et la partie coûtent quelque chose à quitter", () => {
  assert.equal(statutEnJeu("waiting"), true);
  assert.equal(statutEnJeu("playing"), true);
  // Terminé ou abandonné : il n'y a plus rien à perdre, donc rien à confirmer.
  assert.equal(statutEnJeu("finished"), false);
  assert.equal(statutEnJeu("abandoned"), false);
  assert.equal(statutEnJeu(null), false);
  assert.equal(statutEnJeu(undefined), false);
});

test("le magasin n'avertit que sur un vrai changement", () => {
  // Les écrans de jeu réaffirment leur état à chaque relevé du serveur, une
  // fois par seconde : prévenir à chaque fois relancerait un rendu pour rien.
  assert.equal(lirePartieEnCours(), false);
  ecoutes.length = 0;
  setPartieEnCours(false);
  assert.deepEqual(ecoutes, [], "un état identique ne doit rien émettre");
  setPartieEnCours(true);
  assert.equal(lirePartieEnCours(), true);
  assert.equal(ecoutes.length, 1);
  setPartieEnCours(true);
  assert.equal(ecoutes.length, 1, "toujours rien de neuf à annoncer");
  setPartieEnCours(false);
  assert.equal(lirePartieEnCours(), false);
  assert.equal(ecoutes.length, 2);
});
