import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

/**
 * Toute classe de globals.css a un utilisateur, et toute animation aussi.
 *
 * Vingt classes n'en avaient plus — la révélation et les chutes d'avant la
 * refonte de la royale (0.53), la course et la bulle du duel, un halo — et
 * les listes de mouvement réduit les gardaient encore. Du CSS mort se lit
 * comme du CSS vivant : retoucher `@keyframes royale-sortie` pour ralentir une
 * chute ne changeait rien à l'écran, la grille jouait `royale-sortie-lente`.
 *
 * Une animation se juge à ses utilisateurs et non à son nom : des
 * `@keyframes` survivent à la classe qui portait leur nom tant qu'une autre
 * classe les joue encore.
 */
const RACINE = join(import.meta.dirname, "..");
const CSS = readFileSync(join(RACINE, "app", "globals.css"), "utf8");

/**
 * Les noms que le code fabrique au lieu de les écrire. Chacun doit être
 * réellement fabriqué quelque part — voir le dernier test — pour qu'une
 * tolérance ne survive pas à son usage.
 */
const PREFIXES_FABRIQUES = ["duel-entree-", "sticker--", "rideau-"];

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx?$/.test(nom) && !nom.includes(".test.") ? [chemin] : [];
  });
}

const CODE = ["app", "components", "lib"]
  .flatMap((d) => sources(join(RACINE, d)))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

interface Regle {
  prelude: string;
  corps: string;
}

/** Les règles d'une feuille, celles des @media et @supports comprises. Commentaires blanchis. */
function regles(source: string): Regle[] {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const trouvees: Regle[] = [];
  let debut = 0;
  let profondeur = 0;
  let ouvre = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (c === "{") {
      if (profondeur === 0) ouvre = i;
      profondeur++;
    } else if (c === "}") {
      profondeur--;
      if (profondeur === 0) {
        const prelude = css.slice(debut, ouvre).trim().replace(/\s+/g, " ");
        const corps = css.slice(ouvre + 1, i);
        if (/^@(media|supports|layer)\b/.test(prelude)) trouvees.push(...regles(corps));
        else trouvees.push({ prelude, corps });
        debut = i + 1;
      }
    } else if (c === ";" && profondeur === 0) {
      debut = i + 1;
    }
  }
  return trouvees;
}

const REGLES = regles(CSS);
const mot = (nom: string) => new RegExp(`(?<![\\w-])${nom.replace(/[-]/g, "\\-")}(?![\\w-])`);
const fabrique = (nom: string) => PREFIXES_FABRIQUES.some((p) => nom.startsWith(p));

describe("globals.css", () => {
  it("n'a pas de classe sans utilisateur", () => {
    const classes = new Set(
      REGLES.filter((r) => !r.prelude.startsWith("@")).flatMap((r) =>
        [...r.prelude.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]),
      ),
    );
    assert.ok(classes.size > 100, `trop peu de classes lues (${classes.size}) : le test ne regarde plus rien`);
    const mortes = [...classes].filter((c) => !fabrique(c) && !mot(c).test(CODE)).sort();
    assert.deepEqual(mortes, []);
  });

  it("n'a pas d'animation sans utilisateur", () => {
    // Un utilisateur, c'est une règle qui la nomme — dans `animation`, ou dans
    // une propriété personnalisée que lit une autre règle (`--arrivee-nom`) —
    // ou du code qui la nomme.
    const animations = REGLES.flatMap((r) => /^@keyframes ([\w-]+)$/.exec(r.prelude)?.[1] ?? []);
    const declarations = REGLES.filter((r) => !r.prelude.startsWith("@keyframes")).map((r) => r.corps).join("\n");
    assert.ok(animations.length > 50, `trop peu d'animations lues (${animations.length})`);
    const mortes = animations.filter((a) => !fabrique(a) && !mot(a).test(declarations) && !mot(a).test(CODE)).sort();
    assert.deepEqual(mortes, []);
  });

  it("ne tolère que des noms que le code fabrique vraiment", () => {
    for (const prefixe of PREFIXES_FABRIQUES) {
      assert.ok(CODE.includes(`${prefixe}\${`), `« ${prefixe} » n'est plus fabriqué nulle part : retirer la tolérance`);
    }
  });
});
