import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { SoloPlay } from "@/components/solo/solo-play";
import type { EtatSolo } from "./queries";

/**
 * L'ordre des propositions d'une séance, d'un rendu à l'autre.
 *
 * L'écran les remélangeait au hasard pendant le rendu : le serveur en
 * dessinait un ordre, le navigateur un autre, et React levait une erreur
 * d'hydratation (#418) à chaque page ouverte en pleine question — l'ordre
 * changeait aussi à chaque rechargement (parcours de comportement du
 * 2 décembre 2026). Le serveur les mélange désormais lui-même
 * (lib/quiz/ordre-servi.ts) : l'écran garde son ordre.
 */
const etat: EtatSolo = {
  id: "seance-1",
  total: 5,
  currentIndex: 0,
  theme: null,
  timerSeconds: 15,
  question: {
    id: "q-1",
    mode: "qcm",
    question: "Quel est le symbole chimique de l'or ?",
    choices: ["Fe", "Au", "Ag", "Or"],
    image: null,
    documentId: "doc",
    documentTitle: "Doc",
    documentSlug: "doc",
  },
  questionElapsedMs: 2_000,
  enPause: false,
  lecture: 1,
  monChoix: null,
  corrige: null,
  points: 0,
  justes: 0,
  finie: false,
};

/** Un routeur en carton : l'écran le demande, le rendu ne s'en sert pas. */
const routeur = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
const rendu = () =>
  renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      { value: routeur as never },
      createElement(FournisseurDeLangue, { langue: "fr" } as ComponentProps<typeof FournisseurDeLangue>, createElement(SoloPlay, { etat })),
    ),
  );

describe("l'ordre des propositions à l'écran", () => {
  it("est celui que le serveur a servi, à chaque rendu", () => {
    const html = rendu();
    const ordre = ["Fe", "Au", "Ag", "Or"].map((c) => html.indexOf(`>${c}<`));
    assert.ok(ordre.every((i) => i > 0), `propositions introuvables : ${ordre}`);
    assert.deepEqual([...ordre].sort((a, b) => a - b), ordre, "l'écran a remélangé les propositions");
    for (let k = 0; k < 5; k++) assert.equal(rendu(), html, "deux rendus de la même séance diffèrent");
  });
});
