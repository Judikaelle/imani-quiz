import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { CLASSES_DENTREE, ENTREES, classeDEntree } from "./entrees";
import { fusionner, REGLAGE_DEFAUT } from "./reglage";

const CSS = readFileSync(join(import.meta.dirname, "..", "..", "app", "globals.css"), "utf8");

/** Le corps d'un bloc `@keyframes`, accolades comprises. */
function imagesCles(nom: string): string | null {
  const debut = CSS.indexOf(`@keyframes ${nom} {`);
  if (debut === -1) return null;
  let profondeur = 0;
  for (let i = CSS.indexOf("{", debut); i < CSS.length; i++) {
    if (CSS[i] === "{") profondeur++;
    if (CSS[i] === "}" && --profondeur === 0) return CSS.slice(debut, i + 1);
  }
  return null;
}

describe("le catalogue des entrées", () => {
  it("offre plus que le rebond, et chaque entrée existe dans la feuille de style", () => {
    assert.ok(ENTREES.length > 1);
    for (const classe of CLASSES_DENTREE) {
      assert.match(CSS, new RegExp(`^\\.${classe}\\s*\\{`, "m"), `${classe} n'a pas de règle dans globals.css`);
      assert.ok(imagesCles(classe), `${classe} n'a pas d'images-clés`);
    }
  });

  it("n'anime jamais `transform`, pour ne pas prendre sa place au placement", () => {
    // Le placement d'un bloc passe par `transform`. Une entrée qui l'animerait
    // le lui prendrait des mains pendant qu'elle court — et `both` l'y
    // laisserait pour de bon : le bloc réglé au Banc retomberait à sa place
    // d'origine. C'est arrivé au décompte avec `duel-drop`.
    for (const classe of CLASSES_DENTREE) {
      assert.doesNotMatch(imagesCles(classe) ?? "", /(^|[^-])transform\s*:/, `${classe} anime transform`);
    }
  });

  it("l'entrée d'origine ne pose aucune classe", () => {
    assert.equal(classeDEntree(""), "");
    assert.equal(classeDEntree(undefined), "");
  });
});

describe("fusionner — les entrées des blocs", () => {
  it("un profil d'avant le catalogue garde les entrées d'origine", () => {
    assert.deepEqual(fusionner({ temps: { question: 7000 } }).entrees, REGLAGE_DEFAUT.entrees);
  });

  it("garde une entrée connue, écarte une inconnue", () => {
    const r = fusionner({ entrees: { enonce: "zoom", tableau: "coup-de-pied", colonnes: 3 } });
    assert.equal(r.entrees.enonce, "zoom");
    assert.equal(r.entrees.tableau, "");
    assert.equal(r.entrees.colonnes, "");
  });
});
