import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Un effet qui vaut pour toute la scène doit être peint sur toute la scène.
 *
 * La teinte d'ambiance du projecteur était posée sur la colonne de contenu,
 * large de max-w-5xl et centrée : sur un écran large, au lieu de colorer le
 * duel, elle dessinait un rectangle plus clair au milieu, aux bords nets. Le
 * défaut ne se voit pas sur un écran étroit, où la colonne occupe toute la
 * largeur — d'où ce test, qui le voit à toutes les tailles.
 */
const RACINE = join(import.meta.dirname, "..", "..");

/** L'élément JSX qui porte cette propriété de style, tel qu'il est écrit. */
function elementPortant(source: string, style: string): string {
  const i = source.indexOf(style);
  assert.notEqual(i, -1, `aucun élément ne porte ${style}`);
  const debut = source.lastIndexOf("<", i);
  return source.slice(debut, i);
}

test("la teinte d'ambiance couvre la scène, pas la colonne", () => {
  const source = readFileSync(join(RACINE, "components/quiz/duel-reveal.tsx"), "utf8");
  const el = elementPortant(source, "background: mood.wash");
  assert.match(el, /\bfixed\b/, "la couche doit être fixe");
  assert.match(el, /\binset-0\b/, "la couche doit couvrir le cadre entier");
  assert.doesNotMatch(el, /\bmax-w-/, "une largeur maximale la ramènerait à une bande centrale");
});

/**
 * Les écrans réservaient en haut la hauteur d'une barre de réglages audio,
 * retirée depuis. La soustraction restait, et laissait une bande morte en bas
 * — visible au projecteur, où la teinte s'arrêtait net avant le bas de page.
 */
function tsx(dir: string): string[] {
  return readdirSync(dir).flatMap((nom) => {
    const chemin = join(dir, nom);
    if (statSync(chemin).isDirectory()) return tsx(chemin);
    return /\.tsx$/.test(nom) ? [chemin] : [];
  });
}

test("aucun écran ne réserve la place d'une barre disparue", () => {
  const fautifs: string[] = [];
  for (const dossier of ["app", "components"]) {
    for (const f of tsx(join(RACINE, dossier))) {
      const source = readFileSync(f, "utf8");
      for (const [i, ligne] of source.split("\n").entries()) {
        if (/calc\(100dvh\s*-/.test(ligne)) fautifs.push(`${f.replace(RACINE + "/", "")}:${i + 1}`);
      }
    }
  }
  assert.deepEqual(fautifs, []);
});
