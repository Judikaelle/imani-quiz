import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Le curseur de la manette tient à trois pièces posées dans trois fichiers :
 * l'attribut sur la racine, la règle de style qui s'y accroche, et la cible
 * d'entrée déclarée par l'écran. Aucune ne se comprend seule — retirer
 * n'importe laquelle laisse une navigation qui fonctionne sans qu'on voie où
 * l'on est, ce qui ne se remarque pas au clavier ni à la souris.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const lire = (...p: string[]) => readFileSync(join(RACINE, ...p), "utf8");

test("l'anneau de focus ne dépend pas de l'heuristique du navigateur", () => {
  // `:focus-visible` refuse de s'appliquer à un focus déplacé par programme
  // quand le dernier geste était un clic — c'est-à-dire à chaque déplacement
  // à la manette après avoir cliqué une fois.
  const css = lire("app", "globals.css");
  const i = css.indexOf('[data-gamepad="on"] :focus {');
  assert.notEqual(i, -1, 'la règle [data-gamepad="on"] :focus est introuvable');
  const regle = css.slice(i, css.indexOf("}", i));
  assert.match(regle, /outline: 4px solid var\(--candy-gold\)/);

  // Les deux pièges de cette règle, tous deux rencontrés :
  assert.doesNotMatch(
    regle,
    /border-radius/,
    "un border-radius s'appliquerait à l'élément et écraserait le sien : anneau carré autour d'une gélule",
  );
  assert.doesNotMatch(
    regle,
    /animation/,
    "une animation remplacerait celle de l'élément, qui repartirait de zéro en perdant le focus",
  );
});

test("l'attribut est posé et retiré avec le mode manette", () => {
  const source = lire("components", "gamepad", "gamepad-navigator.tsx");
  assert.match(source, /dataset\.gamepad = "on"/);
  assert.match(source, /delete document\.documentElement\.dataset\.gamepad/, "sans retrait, l'anneau survivrait à la manette");
});

test("les écrans de menu déclarent où la manette se pose", () => {
  // Le marquage vit dans la liste partagée par le menu et par Jouer : les
  // deux écrans posent donc leur curseur, et un seul endroit le décide.
  const liste = lire("components", "menu", "liste-du-menu.tsx");
  assert.match(liste, /data-gamepad-default/, "sans cible déclarée, le curseur arrive sur le bouton du volume");
  // Une seule pose de l'attribut — la mention dans le commentaire ne compte
  // pas : deux cibles rendraient l'entrée dépendante de l'ordre du DOM, ce
  // qu'on cherche précisément à ne plus subir.
  assert.equal(liste.match(/data-gamepad-default=/g)?.length, 1);
  assert.match(liste, /i === 0/, "la cible est la première entrée, pas une au hasard");
  for (const ecran of [["app", "(menu)", "page.tsx"], ["app", "(menu)", "jouer", "page.tsx"]]) {
    assert.match(lire(...ecran), /ListeDuMenu/, `${ecran.join("/")} doit rendre la liste qui porte la cible`);
  }
  assert.match(lire("lib", "gamepad", "use-gamepad-navigation.ts"), /\[data-gamepad-default\]/);
});

test("le drapeau « Signaler » n'est jamais le point d'entrée de la manette", () => {
  // Pendant la lecture, il était le seul élément du contenu : la manette s'y
  // posait d'office, et un appui sur A signalait la question. Il porte la
  // marque, et l'entrée la respecte — dans l'écran comme dans une fenêtre.
  assert.match(lire("components", "signalement", "bouton-signaler.tsx"), /data-gamepad-pas-d-entree=""/);
  const navigation = lire("lib", "gamepad", "use-gamepad-navigation.ts");
  assert.equal(
    navigation.match(/choisirEntree\([^;\n]*pasDEntree\);/g)?.length,
    2,
    "les deux appels de choisirEntree doivent écarter les éléments marqués",
  );
  assert.match(navigation, /hasAttribute\("data-gamepad-pas-d-entree"\)/);
});

test("une direction sans curseur part du contenu, et la manette voit toutes les fenêtres", () => {
  // La décision est dans departSansCurseur (lib/gamepad/choisir.test.ts) ; ce
  // test garde qu'elle est bien celle que la croix consulte, au lieu du
  // premier bouton du document. Audit d'accessibilité du 20 novembre 2026.
  const navigation = lire("lib", "gamepad", "use-gamepad-navigation.ts");
  assert.match(navigation, /departSansCurseur\(/);
  assert.doesNotMatch(navigation, /return candidates\[0\]/, "le premier bouton du document reviendrait comme point de départ");
  assert.match(navigation, /querySelectorAll<HTMLElement>\(FENETRES_MODALES\)/);
});
