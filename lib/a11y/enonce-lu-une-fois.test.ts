import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MachineAEcrire } from "@/components/quiz/reveal/machine-a-ecrire";
import { foisLu, texteLu } from "./texte-lu";

/**
 * L'énoncé qui s'écrit se lit une fois, et une seule.
 *
 * La partie déjà tapée restait lisible, et la copie sr-only du texte entier
 * la suivait : en parcourant le paragraphe, un lecteur d'écran lisait le
 * morceau tapé puis la phrase entière — et, la frappe finie, la question deux
 * fois de suite, sur le temps de la lecture ou du chrono. Relevé par l'audit
 * d'accessibilité du 20 novembre 2026, deux dimensions.
 */
const ENONCE = "Quelle planète compte le plus de lunes connues ?";
const rendu = (depuisMs: number) => renderToStaticMarkup(createElement(MachineAEcrire, { texte: ENONCE, depuisMs }));

describe("l'énoncé de la machine à écrire", () => {
  it("se lit une seule fois, la frappe finie", () => {
    assert.equal(foisLu(rendu(Number.MAX_SAFE_INTEGER), ENONCE), 1, texteLu(rendu(Number.MAX_SAFE_INTEGER)));
  });

  it("se lit en entier, et une seule fois, pendant la frappe", () => {
    // À mi-frappe : le morceau tapé ne s'entend pas avant la phrase entière.
    const html = rendu(1_500);
    assert.equal(texteLu(html), ENONCE);
  });

  it("reste à l'écran : la partie tapée est masquée à la lecture, pas retirée", () => {
    assert.match(rendu(Number.MAX_SAFE_INTEGER), /aria-hidden="true">Quelle planète/);
  });
});
