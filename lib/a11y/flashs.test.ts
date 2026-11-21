import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * La coupure de courant de la trappe ne clignote pas.
 *
 * La feinte « coupure » de la Battle Royale pose un noir à 94 % sur tout
 * l'écran. Elle jouait `trappe-panne 500ms steps(1)` : opacité 1, 0, 1, 0,2,
 * puis 1 — quatre inversions en 300 ms, deux flashs en rafale sur presque
 * toute la surface, à un moment que personne ne voit venir (la feinte tombe
 * au hasard). C'est sous le seuil de trois flashs par seconde de WCAG 2.3.1,
 * mais avec une marge d'un seul flash, et sur la plus grande surface qui
 * soit : le risque pour une personne photosensible était réel (audit du
 * 20 novembre 2026). Le noir tombe maintenant d'un seul fondu.
 *
 * Ce garde compte les inversions de l'animation : une seule montée vers le
 * noir, aucune redescente. L'effet à l'œil — la coupure se lit-elle encore
 * comme une coupure — se regarde.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "..", "app", "globals.css"), "utf8");

/** Les opacités successives d'une animation, dans l'ordre de ses images-clés. */
function opacites(nom: string): number[] {
  const i = CSS.indexOf(`@keyframes ${nom} {`);
  assert.notEqual(i, -1, `les images-clés « ${nom} » sont introuvables`);
  const fin = CSS.indexOf("\n}\n", i);
  const corps = CSS.slice(i, fin);
  const valeurs: { a: number; o: number }[] = [];
  for (const m of corps.matchAll(/(from|to|\d+(?:\.\d+)?%)\s*\{([^}]*)\}/g)) {
    const o = /opacity:\s*([\d.]+)/.exec(m[2]);
    if (!o) continue;
    const a = m[1] === "from" ? 0 : m[1] === "to" ? 100 : Number(m[1].slice(0, -1));
    valeurs.push({ a, o: Number(o[1]) });
  }
  return valeurs.sort((x, y) => x.a - y.a).map((v) => v.o);
}

/**
 * Combien de fois la luminance change de sens. L'élément part caché
 * (`visibility: hidden`, donc clair à l'écran) : on part d'une opacité nulle.
 * Un écart de moins de 10 % n'est pas un changement, comme pour WCAG.
 */
function inversions(suite: number[]): number {
  let sens = 0;
  let compte = 0;
  let precedente = 0;
  for (const o of suite) {
    if (Math.abs(o - precedente) < 0.1) continue;
    const nouveau = Math.sign(o - precedente);
    if (sens !== 0 && nouveau !== sens) compte++;
    sens = nouveau;
    precedente = o;
  }
  return compte;
}

/** La déclaration d'animation de la coupure, quand elle est visible. */
function regleVisible(): string {
  const selecteur = ".trappe-calque .trappe-panne[data-visible] {";
  const i = CSS.indexOf(selecteur);
  assert.notEqual(i, -1, "la règle de la coupure visible est introuvable");
  return CSS.slice(i, CSS.indexOf("}", i));
}

describe("la coupure de courant de la trappe", () => {
  it("tombe au noir d'un seul fondu, sans redescendre", () => {
    const suite = opacites("trappe-panne");
    assert.ok(suite.length > 0, "l'animation doit porter des opacités");
    assert.equal(inversions(suite), 0, `le noir clignote : ${suite.join(" → ")}`);
  });

  it("ne joue ni en marches ni en boucle", () => {
    const regle = regleVisible();
    assert.doesNotMatch(regle, /steps\(/, "des marches font des bascules franches, pas un fondu");
    assert.doesNotMatch(regle, /infinite/);
  });

  it("s'arrête sous mouvement réduit", () => {
    // Déjà vrai avant l'audit ; gardé ici avec le reste de la coupure.
    const coupee = [...CSS.matchAll(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}\n/g)].some(([, bloc]) =>
      [...bloc.matchAll(/([^{}]+)\{([^{}]*)\}/g)].some(
        ([, selecteurs, corps]) =>
          selecteurs.split(",").some((s) => s.trim() === ".trappe-calque .trappe-panne[data-visible]") && /animation:\s*none/.test(corps),
      ),
    );
    assert.ok(coupee, "la coupure doit figurer parmi les animations coupées sous mouvement réduit");
  });
});
