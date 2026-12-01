import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { TimeAnnouncer } from "@/components/quiz/time-announcer";

/**
 * La région du chrono existe avant que le chrono parte.
 *
 * Elle n'était montée qu'en phase de réponse, donc avec son premier texte :
 * avec un chrono de 10 s (un salon réglé ainsi), elle naissait sur
 * « 10 secondes. », que bien des couples navigateur et lecteur d'écran ne
 * lisent pas — le premier signal du temps tombait à 5 s. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026.
 */
describe("la région vivante du chrono", () => {
  const rendu = (actif: boolean, secondsLeft: number) =>
    renderToStaticMarkup(
      createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(TimeAnnouncer, { actif, secondsLeft, saignee: true })),
    );

  it("est montée, vide, tant que le chrono ne court pas", () => {
    assert.equal(rendu(false, 10), '<div aria-live="polite" aria-atomic="true" class="sr-only"></div>');
  });

  it("parle aux seuils une fois le chrono parti", () => {
    assert.match(rendu(true, 10), />10 secondes\.</);
  });

  it("n'est plus montée sous condition par les écrans de question", () => {
    for (const fichier of ["components/quiz/tour-de-question.tsx", "components/solo/solo-play.tsx"]) {
      const source = readFileSync(join(import.meta.dirname, "..", "..", fichier), "utf8");
      assert.doesNotMatch(source, /&&\s*<TimeAnnouncer/, fichier);
      assert.match(source, /<TimeAnnouncer\s+actif=/, fichier);
    }
  });
});
