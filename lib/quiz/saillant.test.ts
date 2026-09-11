import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decouperSaillants } from "./saillant";

const forts = (t: string) => decouperSaillants(t).filter((m) => m.fort).map((m) => m.texte);
const recolle = (t: string) => decouperSaillants(t).map((m) => m.texte).join("");

describe("les faits saillants d'une explication", () => {
  it("met en gras la quantité et ce qu'elle compte", () => {
    // La phrase de la capture qui a demandé cette fonction.
    const texte =
      "Environ 90% des séismes mondiaux et les trois quarts des volcans actifs de la planète se concentrent le long de cette zone.";
    assert.deepEqual(forts(texte), ["90% des séismes", "les trois quarts des volcans"]);
  });

  it("reconnaît les grandeurs avec unité et les millésimes", () => {
    assert.deepEqual(forts("La Révolution éclate en 1789."), ["1789"]);
    assert.deepEqual(forts("Il mesure 8 848 mètres."), ["8 848 mètres"]);
    assert.deepEqual(forts("On en compte 2 millions d'habitants."), ["2 millions d'habitants"]);
  });

  it("ne met rien en gras quand il n'y a pas de fait à saisir", () => {
    // Mieux vaut aucun surlignage qu'un surlignage au hasard : il attirerait
    // l'œil sur du vide, et laisserait croire que l'essentiel est ailleurs.
    assert.deepEqual(forts("Parce que c'est ainsi, et pas autrement."), []);
  });

  it("s'arrête à trois, pour qu'il reste quelque chose à ressortir", () => {
    const dense = "5 %, 10 %, 15 %, 20 % et 25 % des cas.";
    assert.equal(forts(dense).length, 3);
  });

  it("rend toujours le texte entier", () => {
    // Recoller les morceaux doit redonner l'original : un découpage qui perd
    // un bout ferait disparaître une partie de l'explication à l'écran.
    for (const t of [
      "Environ 90% des séismes mondiaux et les trois quarts des volcans.",
      "Aucune grandeur ici.",
      "1789, puis 1830, puis 1848, puis 1870.",
      "",
    ]) {
      assert.equal(recolle(t), t);
    }
  });
});
