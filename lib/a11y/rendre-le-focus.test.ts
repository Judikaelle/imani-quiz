import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rendreLeFocus } from "./piege-a-focus";

describe("rendre le focus en refermant une fenêtre", () => {
  it("le rend à l'élément d'où l'on venait", () => {
    assert.equal(rendreLeFocus({ isConnected: true }, false), true);
  });

  it("pas s'il a disparu avec l'écran", () => {
    assert.equal(rendreLeFocus({ isConnected: false }, false), false);
    assert.equal(rendreLeFocus(null, false), false);
  });

  it("pas si une autre fenêtre vient de s'ouvrir et a pris le focus", () => {
    // Le cas reproduit le 14 novembre 2026 : la pause se refermait en ouvrant
    // « Quitter la partie ? », rendait le focus à la proposition d'avant — et
    // une Entrée répondait à une question cachée sous la confirmation.
    assert.equal(rendreLeFocus({ isConnected: true }, true), false);
  });
});
