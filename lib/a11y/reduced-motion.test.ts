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
