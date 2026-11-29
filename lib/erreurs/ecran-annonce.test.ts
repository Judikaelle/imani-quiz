import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Erreur from "@/app/error";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";

/**
 * « Ça a cassé » se dit, et reprend le focus.
 *
 * Quand la panne venait d'une action sur la même page — « Rejouer » dans
 * l'historique —, l'adresse ne changeait pas : l'annonceur de routes se
 * taisait, le bouton cliqué disparaissait et le focus tombait sur <body>. Au
 * lecteur d'écran, on n'apprenait pas que la page avait cassé ; au clavier,
 * on repartait de zéro. Relevé par l'audit d'accessibilité du 20 novembre
 * 2026.
 *
 * Le rendu statique ne voit pas le focus bouger : il vérifie que le titre
 * peut le recevoir et que l'explication est une alerte, et la source qu'il le
 * reçoit au montage. Le geste lui-même se vérifie au clavier.
 */
describe("l'écran « Ça a cassé »", () => {
  const html = renderToStaticMarkup(
    createElement(
      FournisseurDeLangue,
      { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>,
      createElement(Erreur, { error: new Error("boum"), retry: () => {} }),
    ),
  );

  it("pose son titre comme cible du focus", () => {
    assert.match(html, /<h1[^>]*tabindex="-1"[^>]*>\s*Ça a cassé/);
  });

  it("y pose le focus au montage", () => {
    const source = readFileSync(join(import.meta.dirname, "..", "..", "app", "error.tsx"), "utf8");
    // Au titre, ou à « Réessayer » en mode manette, dont la boucle ne reprend
    // pas un curseur posé ailleurs que sur <body>.
    assert.match(source, /\(enManette \? reessayer\.current : titre\.current\)\?\.focus\(/);
  });

  it("dit ce qui s'est passé dans une alerte", () => {
    assert.match(html, /role="alert"[^>]*>[^<]*Quelque chose n&#x27;a pas tenu/);
  });
});
