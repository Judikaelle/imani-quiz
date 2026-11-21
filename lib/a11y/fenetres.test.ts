import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { autreFenetreOuverte, FENETRES_MODALES, type NoeudSitue } from "./fenetres";

/**
 * Un document en carton : il répond à chaque partie du sélecteur qu'on lui
 * pose, comme `querySelectorAll` le ferait. C'est ce qui compte ici — que la
 * question posée couvre bien les deux sortes de fenêtres.
 */
class Noeud implements NoeudSitue {
  enfants: Noeud[] = [];
  contains(autre: NoeudSitue | null): boolean {
    return autre === this || this.enfants.some((e) => e.contains(autre));
  }
}

function documentAvec(parSelecteur: Record<string, Noeud[]>) {
  return {
    querySelectorAll(selecteur: string): Noeud[] {
      return selecteur.split(",").flatMap((s) => parSelecteur[s.trim()] ?? []);
    },
  };
}

describe("une autre fenêtre ouverte", () => {
  it("compte un <dialog> natif, qui ne porte pas aria-modal", () => {
    // « Tes signalements » (components/ui/modale.tsx) : la pause ne le voyait
    // pas, et s'ouvrait sous lui, invisible.
    const signalements = new Noeud();
    assert.equal(autreFenetreOuverte(documentAvec({ "dialog:modal": [signalements] }), null), true);
  });

  it("compte une fenêtre qui se déclare modale", () => {
    assert.equal(autreFenetreOuverte(documentAvec({ '[aria-modal="true"]': [new Noeud()] }), null), true);
  });

  it("ne compte pas celle qui pose la question, ni ce qu'elle contient", () => {
    // Ouverte, la pause est elle-même une fenêtre : sans cela, elle ne se
    // refermerait plus.
    const pause = new Noeud();
    const dedans = new Noeud();
    pause.enfants.push(dedans);
    assert.equal(autreFenetreOuverte(documentAvec({ '[aria-modal="true"]': [pause, dedans] }), pause), false);
  });

  it("rien d'ouvert : rien à compter", () => {
    assert.equal(autreFenetreOuverte(documentAvec({}), null), false);
  });
});

describe("le sélecteur des fenêtres", () => {
  it("nomme les deux sortes", () => {
    assert.deepEqual(
      FENETRES_MODALES.split(",").map((s) => s.trim()),
      ['[aria-modal="true"]', "dialog:modal"],
    );
  });
});
