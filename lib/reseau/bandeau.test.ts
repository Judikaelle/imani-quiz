import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";
import { texteLu } from "@/lib/a11y/texte-lu";

/**
 * Le bandeau dit d'où vient la panne.
 *
 * Il affichait « Connexion perdue » à chaque échec du sondage. Une erreur du
 * serveur n'est pas une coupure : le dire envoie chacun vérifier son réseau,
 * quand rien n'y peut rien.
 */
describe("le bandeau des échecs du sondage", () => {
  const rendu = (props: { visible: boolean; panneServeur?: boolean }) =>
    renderToStaticMarkup(
      createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(BandeauHorsLigne, props)),
    );

  it("dit que c'est le serveur quand c'est lui", () => {
    const html = rendu({ visible: true, panneServeur: true });
    assert.match(html, /Le serveur a un souci/);
    assert.doesNotMatch(html, /Connexion perdue/);
  });

  it("garde « Connexion perdue » pour une coupure", () => {
    assert.match(rendu({ visible: true }), /Connexion perdue/);
  });

  it("se dit en anglais quand la langue l'est", () => {
    const html = renderToStaticMarkup(
      createElement(FournisseurDeLangue, { langue: "en" } as ComponentProps<typeof FournisseurDeLangue>, createElement(BandeauHorsLigne, { visible: true })),
    );
    assert.match(html, /Connection lost/);
    assert.doesNotMatch(html, /Connexion perdue/);
  });

  it("ne dit rien tant que le sondage répond", () => {
    assert.equal(texteLu(rendu({ visible: false, panneServeur: true })), "");
  });

  /*
   * LA RÉGION VIVANTE EXISTE AVANT LA PANNE. Elle naissait avec son texte
   * (`if (!visible) return null`) : un conteneur qui apparaît en même temps
   * que ce qu'il dit n'est pas lu par une bonne partie des couples navigateur
   * et lecteur d'écran — et l'on croyait ses réponses parties. Relevé par
   * l'audit d'accessibilité du 20 novembre 2026.
   */
  it("garde sa région vivante montée, vide, tant que tout va bien", () => {
    assert.match(rendu({ visible: false }), /role="status"/);
  });
});
