import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BandeauHorsLigne } from "@/components/ui/bandeau-hors-ligne";

/**
 * Le bandeau dit d'où vient la panne.
 *
 * Il affichait « Connexion perdue » à chaque échec du sondage. Une erreur du
 * serveur n'est pas une coupure : le dire envoie chacun vérifier son réseau,
 * quand rien n'y peut rien.
 */
describe("le bandeau des échecs du sondage", () => {
  const rendu = (props: { visible: boolean; panneServeur?: boolean }) =>
    renderToStaticMarkup(createElement(BandeauHorsLigne, props));

  it("dit que c'est le serveur quand c'est lui", () => {
    const html = rendu({ visible: true, panneServeur: true });
    assert.match(html, /Le serveur a un souci/);
    assert.doesNotMatch(html, /Connexion perdue/);
  });

  it("garde « Connexion perdue » pour une coupure", () => {
    assert.match(rendu({ visible: true }), /Connexion perdue/);
  });

  it("ne dit rien tant que le sondage répond", () => {
    assert.equal(rendu({ visible: false, panneServeur: true }), "");
  });
});
