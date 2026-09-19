import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { MOOD, teinteDeLaScene } from "@/components/quiz/reveal/headline";
import type { RevealMood } from "@/lib/duel/reveal-script";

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
  const el = elementPortant(source, "background: teinteDeLaScene(");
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

/**
 * Un seul contexte d'empilement pour tout le duel.
 *
 * Le décor est en `position: fixed` avec un z-index de 0 : il se peint
 * au-dessus d'un contenu non positionné. L'enveloppe de duel-play pose donc
 * `relative z-10` une fois, pour toutes les phases. Chaque phase le reposait
 * aussi, par prudence — et un contexte d'empilement imbriqué de la taille de
 * l'écran fait composer sa boîte à part : sous Firefox, un voile gris
 * d'environ 11 % se posait sur elle seule, avec une arête nette à la limite
 * de la colonne. C'est la bande claire que le projecteur montrait au milieu.
 */
const PHASES = [
  "components/quiz/duel-reveal.tsx",
  "components/quiz/duel-menu.tsx",
  "components/quiz/duel-results.tsx",
];

function sansCommentaires(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*(\/\/|\*).*$/gm, "");
}

test("les phases du duel ne reposent pas de contexte d'empilement", () => {
  for (const f of PHASES) {
    const source = sansCommentaires(readFileSync(join(RACINE, f), "utf8"));
    assert.doesNotMatch(source, /\bz-10\b/, `${f} : l'enveloppe de duel-play s'en charge déjà`);
  }
  // Et l'enveloppe, elle, doit rester le seul endroit qui le pose.
  const play = sansCommentaires(readFileSync(join(RACINE, "components/quiz/duel-play.tsx"), "utf8"));
  assert.equal(play.match(/\bz-10\b/g)?.length, 1, "duel-play ne doit poser qu'un seul z-10");
});

/**
 * La première des règles qu'on s'est données pour le projecteur : rien de ce
 * qui découle du résultat ne paraît avant le résultat.
 *
 * La teinte était la plus grosse fuite, et la moins visible : l'ambiance vient
 * du scénario, le scénario du résultat. On voyait donc du rouge — un pari qui
 * s'effondre — pendant que l'énoncé s'écrivait encore, et la carte n'avait
 * plus rien à révéler.
 */
test("la teinte ne dit rien avant le verdict", () => {
  const humeurs = Object.keys(MOOD) as RevealMood[];
  assert.ok(humeurs.length > 0);
  for (const humeur of humeurs) {
    assert.equal(teinteDeLaScene(humeur, false), "transparent", `« ${humeur} » se peint avant le verdict`);
    assert.equal(teinteDeLaScene(humeur, true), MOOD[humeur].wash, `« ${humeur} » perd sa teinte après le verdict`);
  }
  // Et au moins une humeur doit réellement peindre quelque chose, sans quoi le
  // test passerait sur un catalogue vide de couleurs.
  assert.ok(humeurs.some((h) => MOOD[h].wash !== "transparent"), "aucune humeur ne peint rien");
});
