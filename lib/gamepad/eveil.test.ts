import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

/**
 * Les écouteurs « gamepadconnected » ne commandent rien : la boucle lit
 * `navigator.getGamepads()` à chaque image, qu'un événement soit arrivé ou
 * non. Ils ont donc toutes les apparences du code mort.
 *
 * Ils ne le sont pas. Sous Firefox, c'est leur présence qui met en route le
 * service de manettes du document : sans eux, `getGamepads()` rend un tableau
 * vide indéfiniment, et il faut débrancher puis rebrancher la manette pour
 * qu'elle apparaisse. Ce test existe pour qu'on ne les retire pas au prochain
 * ménage — le lien de cause à effet ne se lit pas dans le code appelant.
 */
const SOURCE = readFileSync(
  join(import.meta.dirname, "use-gamepad-navigation.ts"),
  "utf8",
);

test("les écouteurs de connexion restent posés", () => {
  assert.match(
    SOURCE,
    /addEventListener\("gamepadconnected"/,
    "sans cet écouteur, Firefox ne révèle jamais la manette à cette page",
  );
  assert.match(SOURCE, /addEventListener\("gamepaddisconnected"/);
  // Et retirés proprement : le hook se démonte à chaque changement de session.
  assert.match(SOURCE, /removeEventListener\("gamepadconnected"/);
  assert.match(SOURCE, /removeEventListener\("gamepaddisconnected"/);
});

test("ils ne conditionnent pas la lecture", () => {
  // La leçon d'avant : gater la boucle derrière l'événement laissait la
  // navigation morte quand l'appui tombait hors de la fenêtre d'écoute.
  // Chrome ne l'émet qu'au premier appui, et jamais au rechargement d'une
  // page alors que la manette était déjà branchée.
  const boucle = SOURCE.slice(SOURCE.indexOf("function loop()"));
  assert.doesNotMatch(boucle.slice(0, 600), /gamepadconnected/, "la boucle doit lire sans attendre d'événement");
});

test("la lecture est aussi refaite depuis un geste de la personne", () => {
  // La boucle interroge l'API depuis une image d'animation, jamais depuis une
  // pile d'appels activée par un geste. Certains navigateurs réservent l'accès
  // aux périphériques à ces contextes : ces écouteurs sont la seule occasion
  // d'y appeler getGamepads(), et ont eux aussi l'air inutiles.
  assert.match(SOURCE, /addEventListener\("pointerdown"/);
  assert.match(SOURCE, /addEventListener\("keydown"/);
  assert.match(SOURCE, /removeEventListener\("pointerdown"/);
  assert.match(SOURCE, /removeEventListener\("keydown"/);
});

/**
 * La boucle demande-t-elle encore si la page a la main ?
 *
 * `navigator.getGamepads()` ne demande le focus à personne. Sans cette garde,
 * Tricky Quiz ouvert derrière répond aux boutons du jeu qu'on est en train de
 * jouer : le menu navigue, le projecteur s'enchaîne, et rien à l'écran ne le
 * dit. La logique elle-même est testée dans attention.test.ts ; ce test-ci
 * garde le BRANCHEMENT, qui est ce qu'un ménage peut faire disparaître sans
 * qu'aucun test pur ne bronche.
 */
test("la boucle ne lit la manette que pour une page qui a la main", () => {
  assert.match(
    SOURCE,
    /doitAgir\(\{\s*focus: document\.hasFocus\(\)/,
    "sans cette garde, une autre application pilote le jeu",
  );
  assert.match(SOURCE, /tick\(gp, agit\)/, "le verdict doit atteindre la lecture des touches");
});
