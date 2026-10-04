import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Une règle CSS qui en réécrit une autre, sans le dire.
 *
 * Deux règles de premier niveau du même sélecteur, à spécificité égale : la
 * seconde l'emporte, et la première se lit comme si elle comptait encore.
 * « C'est fini », à la fin d'une royale, a hérité ainsi de l'animation du
 * décompte, faite pour disparaître : il s'effaçait au bout de 0,9 s. Et
 * `.royale-brise` annonçait une demi-seconde qu'une règle, neuf cents lignes
 * plus bas, portait à 0,7.
 *
 * Une règle groupée suivie d'une règle propre à l'un de ses sélecteurs reste
 * permise — c'est la façon d'écrire le commun puis le particulier — tant
 * qu'elles ne posent pas la même propriété. `animation-*` et `transition-*`
 * comptent pour leur raccourci, qu'ils réécrivent.
 */

/** Les commentaires blanchis, pas retirés : les numéros de ligne restent justes. */
const sansCommentaires = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));

/** La famille d'une propriété : un raccourci et ses détails se réécrivent l'un l'autre. */
const famille = (propriete: string) =>
  propriete.startsWith("animation") ? "animation" : propriete.startsWith("transition") ? "transition" : propriete;

interface Lecture {
  /** « sélecteur : propriété (lignes a et b) », pour chaque réécriture. */
  conflits: string[];
  /** Les images-clés écrites plus d'une fois. */
  imagesCles: string[];
}

function lire(source: string): Lecture {
  const css = sansCommentaires(source);
  const ligneDe = (i: number) => css.slice(0, i).split("\n").length;
  const posees = new Map<string, number>();
  const conflits: string[] = [];
  const nomsVus = new Map<string, number>();
  const imagesCles: string[] = [];
  let i = 0;
  while (i < css.length) {
    const ouvre = css.indexOf("{", i);
    if (ouvre === -1) break;
    const prelude = css.slice(i, ouvre).replace(/^[\s\S]*;/, "").trim().replace(/\s+/g, " ");
    // La fermeture du bloc, imbrications comprises.
    let profondeur = 1;
    let j = ouvre + 1;
    while (j < css.length && profondeur > 0) {
      if (css[j] === "{") profondeur++;
      else if (css[j] === "}") profondeur--;
      j++;
    }
    const corps = css.slice(ouvre + 1, j - 1);
    if (prelude.startsWith("@keyframes ")) {
      const nom = prelude.slice("@keyframes ".length);
      if (nomsVus.has(nom)) imagesCles.push(`${nom} (lignes ${nomsVus.get(nom)} et ${ligneDe(ouvre)})`);
      else nomsVus.set(nom, ligneDe(ouvre));
    } else if (!prelude.startsWith("@")) {
      // Les déclarations du premier niveau du corps, sans ses blocs imbriqués.
      const declarations = corps.replace(/\{[^{}]*\}/g, "").split(";");
      const proprietes = new Set(
        declarations.map((d) => d.split(":")[0].trim().toLowerCase()).filter((p) => /^[-a-z]+$/.test(p)).map(famille),
      );
      for (const selecteur of prelude.split(",").map((s) => s.trim())) {
        if (selecteur === ":root") continue;
        for (const p of proprietes) {
          const cle = `${selecteur}\u0000${p}`;
          const avant = posees.get(cle);
          if (avant !== undefined) conflits.push(`${selecteur} : ${p} (lignes ${avant} et ${ligneDe(ouvre)})`);
          else posees.set(cle, ligneDe(ouvre));
        }
      }
    }
    i = j;
  }
  return { conflits, imagesCles };
}

describe("la feuille de style", () => {
  const feuille = lire(readFileSync(join(import.meta.dirname, "..", "app", "globals.css"), "utf8"));

  it("ne réécrit pas, plus bas, une propriété qu'une règle du même sélecteur pose déjà", () => {
    assert.deepEqual(feuille.conflits, []);
  });

  it("n'écrit pas deux fois les mêmes images-clés", () => {
    assert.deepEqual(feuille.imagesCles, []);
  });

  it("sait trouver une réécriture, raccourci compris, et laisse passer le commun puis le particulier", () => {
    // Sans ce contre-exemple, les deux tests du dessus passeraient aussi avec
    // une lecture qui ne trouve rien.
    const lu = lire(`
      .a { animation: x 0.5s both; }
      .b, .c { position: absolute; }
      .b { filter: none; }
      @keyframes x { from { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) { .a { animation: none; } }
      .a { animation-duration: 0.7s; }
      @keyframes x { to { opacity: 1; } }
    `);
    assert.deepEqual(lu.conflits, [".a : animation (lignes 2 et 7)"]);
    assert.deepEqual(lu.imagesCles, ["x (lignes 5 et 8)"]);
  });
});
