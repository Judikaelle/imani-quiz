import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Une chute finit absente, et à sa place.
 *
 * Les figures qui tombent de la grille, leur traînée, la goutte et les pièces
 * de la saignée finissaient à 40, 100 ou 120 vh sous leur place — et y
 * restaient, `animation-fill-mode: both` oblige. La page s'allongeait pendant
 * toute la grille, et les pièces de la saignée, restées opaques, attendaient
 * en bas qu'on fasse défiler. La dernière image les rend maintenant
 * transparentes et les ramène à leur origine : absentes, sans rien déborder.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "app", "globals.css"), "utf8");

/** Le corps de la dernière image d'une animation. */
function derniereImage(nom: string): string {
  const debut = CSS.indexOf(`@keyframes ${nom} {`);
  assert.notEqual(debut, -1, `@keyframes ${nom} introuvable`);
  let profondeur = 0;
  let fin = debut;
  for (let i = CSS.indexOf("{", debut); i < CSS.length; i++) {
    if (CSS[i] === "{") profondeur++;
    else if (CSS[i] === "}" && --profondeur === 0) {
      fin = i;
      break;
    }
  }
  const bloc = CSS.slice(debut, fin);
  const cent = bloc.lastIndexOf("100% {");
  assert.notEqual(cent, -1, `${nom} n'a pas de dernière image`);
  return bloc.slice(cent, bloc.indexOf("}", cent));
}

const CHUTES: Record<string, RegExp> = {
  "royale-sortie": /translate:\s*0 0;/,
  "royale-sortie-lente": /translate:\s*0 0;/,
  "royale-fantome": /translate:\s*0 0;/,
  "saignee-goutte": /translate:\s*0 0;/,
  "saignee-piece": /translate:\s*-50% -50%;/,
};

describe("une chute", () => {
  for (const [nom, origine] of Object.entries(CHUTES)) {
    it(`${nom} finit transparente, revenue à son origine`, () => {
      const image = derniereImage(nom);
      assert.match(image, /opacity:\s*0;/, `${nom} finit visible`);
      assert.match(image, origine, `${nom} finit hors de sa place, sous le cadre`);
    });
  }
});
