import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { actionDuClavier } from "./clavier";

/**
 * La royale se joue au clavier (Pierre, 27 octobre 2026) : les flèches comme la
 * croix de la manette, Entrée comme A, Retour comme B.
 */
describe("actionDuClavier — les touches du jeu", () => {
  const libre = { saisie: false, groupe: false, rienAuCurseur: false };

  it("les flèches déplacent le curseur, comme la croix", () => {
    assert.deepEqual(actionDuClavier("ArrowUp", libre), { quoi: "deplacer", direction: "up" });
    assert.deepEqual(actionDuClavier("ArrowDown", libre), { quoi: "deplacer", direction: "down" });
    assert.deepEqual(actionDuClavier("ArrowLeft", libre), { quoi: "deplacer", direction: "left" });
    assert.deepEqual(actionDuClavier("ArrowRight", libre), { quoi: "deplacer", direction: "right" });
  });

  it("Retour revient en arrière, comme B", () => {
    assert.deepEqual(actionDuClavier("Backspace", libre), { quoi: "retour" });
  });

  it("sans rien sous le curseur, une flèche ou Entrée le posent sur la cible de l'écran", () => {
    const vide = { ...libre, rienAuCurseur: true };
    assert.deepEqual(actionDuClavier("ArrowDown", vide), { quoi: "entrer" });
    assert.deepEqual(actionDuClavier("Enter", vide), { quoi: "entrer" });
  });

  it("Entrée sur un bouton : le navigateur le clique, on n'y touche pas", () => {
    assert.equal(actionDuClavier("Enter", libre), null);
  });

  it("dans un champ de saisie, rien : on y écrit, et Retour y efface", () => {
    const saisie = { ...libre, saisie: true };
    for (const touche of ["ArrowUp", "ArrowLeft", "Backspace", "Enter"]) assert.equal(actionDuClavier(touche, saisie), null, touche);
  });

  it("dans un groupe qui se règle aux flèches — les crans —, les flèches restent à lui", () => {
    const groupe = { ...libre, groupe: true };
    assert.equal(actionDuClavier("ArrowRight", groupe), null);
    assert.equal(actionDuClavier("ArrowUp", groupe), null);
    assert.deepEqual(actionDuClavier("Backspace", groupe), { quoi: "retour" });
  });

  it("les autres touches ne sont pas au jeu", () => {
    assert.equal(actionDuClavier("a", libre), null);
    assert.equal(actionDuClavier("Tab", libre), null);
    assert.equal(actionDuClavier("Escape", libre), null, "Échap ouvre déjà le menu de pause");
  });
});
