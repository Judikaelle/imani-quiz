import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AnnonceDeManette } from "@/components/gamepad/gamepad-navigator";
import { texteLu } from "@/lib/a11y/texte-lu";

/**
 * « Manette détectée » s'annonce.
 *
 * Le message naissait avec sa région vivante (`toast !== "aucun" && …`) : un
 * conteneur qui apparaît en même temps que son texte n'est pas lu par une
 * bonne partie des couples navigateur et lecteur d'écran. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026, avec le bandeau « Connexion perdue ».
 */
describe("l'annonce de la manette", () => {
  const rendu = (toast: "aucun" | "detectee" | "deconnectee") => renderToStaticMarkup(createElement(AnnonceDeManette, { toast }));

  it("garde sa région vivante montée, vide, quand il n'y a rien à dire", () => {
    const html = rendu("aucun");
    assert.match(html, /role="status"/);
    assert.equal(texteLu(html), "");
  });

  it("dit la manette branchée, puis débranchée, sans lire l'icône", () => {
    assert.equal(texteLu(rendu("detectee")), "Manette détectée — mode manette actif");
    assert.equal(texteLu(rendu("deconnectee")), "Manette déconnectée");
  });
});
