import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Sous prefers-reduced-motion, la feuille de style coupe les animations et les
 * transitions. Ce qui n'existe qu'à l'intérieur d'une animation disparaît donc
 * avec elle : une capsule de verdict resterait vide, son texte invisible.
 *
 * La règle est donc que l'état d'arrivée soit écrit en clair dans une règle
 * CSS, et que l'animation ou la transition ne fasse que le rejoindre. Ce test
 * la vérifie sur la capsule de réponse, où l'enjeu est lisible : coupée, elle
 * doit rester remplie.
 */
const CSS = readFileSync(join(import.meta.dirname, "..", "..", "app", "globals.css"), "utf8");

/** Le corps d'une règle, sélecteur compris. */
function regle(selecteur: string): string {
  const i = CSS.indexOf(`${selecteur} {`);
  assert.notEqual(i, -1, `la règle « ${selecteur} » est introuvable`);
  return CSS.slice(i, CSS.indexOf("}", i));
}

/** Le corps du bloc de mouvement réduit qui coupe les animations décoratives. */
function blocMouvementReduit(): string {
  // `.duel-rise,` n'apparaît qu'à l'intérieur de ce bloc : on remonte de là
  // vers son ouverture, plutôt que de chercher la première règle @media venue.
  const liste = CSS.indexOf(".duel-rise,");
  assert.notEqual(liste, -1, "la liste des animations coupées est introuvable");
  const i = CSS.lastIndexOf("@media (prefers-reduced-motion: reduce)", liste);
  assert.notEqual(i, -1, "le bloc de mouvement réduit est introuvable");
  const fin = CSS.indexOf("\n}\n", i);
  return CSS.slice(i, fin === -1 ? undefined : fin);
}

test("la capsule peinte est un état déclaré, pas le produit d'une animation", () => {
  // Le piège, et la raison d'être de ce fichier : si la peinture ne vivait que
  // dans les images-clés, couper l'animation laisserait la capsule vide alors
  // que le verdict est tombé. L'état de repos est donc l'arrivée — recouvert —
  // et l'animation ne fait que le rejoindre depuis un disque de rayon nul.
  const vague = regle(".duel-wash::after");
  assert.match(vague, /clip-path:\s*circle\(150%/, "au repos, la vague doit avoir tout recouvert");
  assert.match(CSS, /@keyframes duel-wash-fill \{\s*from \{/, "l'animation doit partir de l'état d'avant, pas y aller");
  assert.match(regle(".duel-capsule--verdict"), /border-color:\s*var\(--duel-verdict\)/);
  assert.match(regle(".duel-capsule--verdict > .duel-texte"), /color:\s*#fff/);
});

test("la capsule sans verdict reste vide", () => {
  // L'inverse compte autant : la capsule se pose avant qu'on sache, et se
  // peindre trop tôt vendrait la mèche. Sans verdict le composant ne rend pas
  // la peinture ; si elle passait quand même, elle serait transparente.
  assert.match(regle(".duel-wash::after"), /background:\s*var\(--duel-verdict,\s*transparent\)/);
  assert.match(regle(".duel-wash i"), /background:\s*var\(--duel-verdict,\s*transparent\)/);
});

test("mouvement réduit : animation et transition sont coupées ensemble", () => {
  const bloc = blocMouvementReduit();
  assert.ok(bloc.includes(".duel-capsule"), "la capsule doit figurer parmi les animations coupées");
  assert.ok(bloc.includes(".duel-wash::after"), "la vague de peinture doit être coupée");
  assert.ok(bloc.includes(".duel-wash i"), "les taches de peinture doivent être coupées");
  // Couper l'animation sans couper la transition laisserait la couleur du
  // texte se dérouler quand même — un demi-correctif qui ne se voit pas.
  assert.match(
    bloc,
    /\.duel-capsule > \.duel-texte \{\n\s*transition: none;/,
    "les transitions de la capsule doivent être coupées aussi",
  );
});

/** Les blocs de premier niveau d'une feuille : prélude, corps. Commentaires blanchis. */
function blocsDePremierNiveau(source: string): { prelude: string; corps: string }[] {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const blocs: { prelude: string; corps: string }[] = [];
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
        blocs.push({ prelude: css.slice(debut, ouvre).trim().replace(/\s+/g, " "), corps: css.slice(ouvre + 1, i) });
        debut = i + 1;
      }
    } else if (c === ";" && profondeur === 0) {
      debut = i + 1;
    }
  }
  return blocs;
}

test("mouvement réduit : toute animation infinie a son pendant", () => {
  // Une animation qui ne s'arrête jamais est la première que le système
  // demande de couper. Le réglage à la manette pulsait pourtant encore : son
  // anneau de cinq pixels suffit à dire qu'on est entré dans le contrôle.
  // Un sélecteur est couvert s'il figure dans un bloc de mouvement réduit, ou
  // si l'un de ses ancêtres y est masqué — `.saignee-piece i` l'est par
  // `.saignee-piece`.
  const blocs = blocsDePremierNiveau(CSS);
  const coupes = new Set(
    blocs
      .filter((b) => b.prelude.startsWith("@media") && b.prelude.includes("prefers-reduced-motion: reduce"))
      .flatMap((b) => blocsDePremierNiveau(b.corps))
      .flatMap((b) => b.prelude.split(",").map((s) => s.trim())),
  );
  const couvert = (selecteur: string) => {
    const morceaux = selecteur.split(" ");
    return morceaux.some((_, i) => coupes.has(morceaux.slice(0, i + 1).join(" ")));
  };
  const nonCoupees = blocs
    .filter((b) => !b.prelude.startsWith("@") && /\binfinite\b/.test(b.corps))
    .flatMap((b) => b.prelude.split(",").map((s) => s.trim()))
    .filter((s) => !couvert(s));
  assert.deepEqual(nonCoupees, []);
});
