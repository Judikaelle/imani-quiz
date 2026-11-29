import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { SoloCreatePanel } from "@/components/solo/solo-create";
import { PANNE_DE_CREATION, phraseDeLEchec, SEANCE_VIDE, SeanceVide, SESSION_EXPIREE } from "./echec-de-creation";

/**
 * Un échec de création de séance dit ce qui s'est passé.
 *
 * Toute exception qui n'était pas une redirection — réseau coupé, session
 * expirée, panne de base — se disait « Aucune question disponible : essaie un
 * autre réglage ». On envoyait chacun changer ses matières quand rien n'y
 * pouvait rien. Relevé par l'audit d'accessibilité du 20 novembre 2026.
 */
describe("l'échec de création d'une séance", () => {
  it("laisse passer la redirection vers la séance : ce n'est pas un échec", () => {
    assert.equal(phraseDeLEchec(new Error("NEXT_REDIRECT;replace;/solo/abc;307;")), null);
  });

  it("dit une panne pour un réseau coupé ou un serveur en erreur, pas une séance vide", () => {
    for (const e of [new TypeError("Failed to fetch"), new Error("An error occurred in the Server Components render."), "n'importe quoi"]) {
      assert.equal(phraseDeLEchec(e), PANNE_DE_CREATION);
    }
  });

  it("a trois phrases distinctes, pour trois causes", () => {
    assert.equal(new Set([SEANCE_VIDE, SESSION_EXPIREE, PANNE_DE_CREATION]).size, 3);
    assert.match(new SeanceVide().message, /Aucune question disponible/);
  });

  it("se dit dans une alerte montée d'avance sous « Commencer une séance »", () => {
    // Le <p> du message n'avait pas de rôle, et naissait avec son texte :
    // appuyer ne produisait rien d'audible, ni pour la panne, ni pour le
    // refus de quota des comptes de démonstration.
    const html = renderToStaticMarkup(
      createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(SoloCreatePanel, { themes: [] })),
    );
    assert.match(html, /<p role="alert"/);
  });
});
