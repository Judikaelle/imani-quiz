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
  const regle = css.slice(css.indexOf('[data-gamepad="on"] :focus {'));
  assert.notEqual(regle, "", 'la règle [data-gamepad="on"] :focus est introuvable');
  assert.match(regle.slice(0, 200), /outline: 4px solid var\(--candy-gold\)/);
  // Et coupée sous mouvement réduit, comme son homologue conditionnelle.
  assert.match(css, /\[data-gamepad="on"\] :focus,/, "l'anneau doit figurer parmi les animations coupées");
});

test("l'attribut est posé et retiré avec le mode manette", () => {
  const source = lire("components", "gamepad", "gamepad-navigator.tsx");
  assert.match(source, /dataset\.gamepad = "on"/);
  assert.match(source, /delete document\.documentElement\.dataset\.gamepad/, "sans retrait, l'anneau survivrait à la manette");
});

test("l'écran d'accueil déclare où la manette se pose", () => {
  const menu = lire("app", "(menu)", "page.tsx");
  assert.match(menu, /data-gamepad-default/, "sans cible déclarée, le curseur arrive sur le bouton du volume");
  // Une seule : deux cibles rendraient l'entrée dépendante de l'ordre du DOM,
  // ce qu'on cherche précisément à ne plus subir.
  assert.equal(menu.match(/data-gamepad-default/g)?.length, 1);
  assert.match(lire("lib", "gamepad", "use-gamepad-navigation.ts"), /\[data-gamepad-default\]/);
});
