import assert from "node:assert/strict";
import test from "node:test";
import { CIBLES_DE_LA_MANETTE } from "./cibles";

/**
 * Le sélecteur est une liste de données : on la lit telle quelle, faute de
 * document où l'essayer. Ce que la croix fait de ces cibles se vérifie à la
 * manette.
 */
const parties = CIBLES_DE_LA_MANETTE.split(",").map((s) => s.trim());

test("la croix atteint la zone de texte d'un signalement, et les listes", () => {
  // « Tes signalements » : la croix passait des motifs à « Envoyer » sans
  // jamais s'arrêter sur la raison. Audit d'accessibilité du 20 novembre 2026.
  for (const balise of ["textarea", "select"]) {
    const partie = parties.find((p) => p.startsWith(balise));
    assert.ok(partie, `${balise} manque au sélecteur : ${CIBLES_DE_LA_MANETTE}`);
    assert.match(partie, /:not\(:disabled\)/, `${balise} désactivé ne doit pas être une cible`);
    assert.match(partie, /:not\(\[tabindex="-1"\]\)/, `${balise} retiré de la navigation doit le rester`);
  }
});

test("les cibles d'avant restent", () => {
  for (const balise of ["button", "a[href]", "input", '[tabindex="0"]']) {
    assert.ok(parties.some((p) => p.startsWith(balise)), `${balise} a disparu du sélecteur`);
  }
});
