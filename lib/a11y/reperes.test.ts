import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { CONTENU_ID } from "@/lib/nav/routes";

/**
 * Le repère principal et l'annonce du changement d'écran.
 *
 * Une navigation côté client ne recharge pas le document : sans ces deux
 * pièces, rien n'annonce l'arrivée et le focus reste accroché au lien qu'on
 * vient de quitter. Elles ne se voient ni au clavier ni à la souris — seul un
 * lecteur d'écran s'en aperçoit — donc rien ne signale leur disparition.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const lire = (...p: string[]) => readFileSync(join(RACINE, ...p), "utf8");

test("le contenu est un repère nommé, focalisable par programme", () => {
  const layout = lire("app", "layout.tsx");
  assert.match(layout, /<main id=\{CONTENU_ID\}/, "le contenu doit porter le repère <main>");
  // tabIndex -1 : atteignable par .focus(), absent de l'ordre de tabulation.
  assert.match(layout, /<main id=\{CONTENU_ID\} tabIndex=\{-1\}/);
  assert.equal(CONTENU_ID, "contenu");
});

test("le changement d'écran est annoncé et rend le focus au contenu", () => {
  const annonceur = lire("components", "ui", "route-announcer.tsx");
  assert.match(annonceur, /aria-live="polite"/, "sans région vivante, l'arrivée est muette");
  assert.match(annonceur, /getElementById\(CONTENU_ID\)\?\.focus/, "le focus doit rejoindre le contenu");
  // Rien au premier rendu : le navigateur annonce déjà la page qu'il vient de
  // charger, et un doublon se remarque plus qu'un silence.
  assert.match(annonceur, /premier\.current/, "la première arrivée ne doit pas être annoncée");
});

test("la manette se pose dans ce repère, jamais dans la barre système", () => {
  assert.match(
    lire("lib", "gamepad", "use-gamepad-navigation.ts"),
    /getElementById\(CONTENU_ID\)/,
    "sans cette borne, le curseur reprend le premier élément du document — un bouton de la barre",
  );
});
