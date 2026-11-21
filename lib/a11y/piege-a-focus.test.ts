import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { armerLePiege } from "./piege-a-focus";

/**
 * Le piège à focus, joué dans un document en carton.
 *
 * Son ancien test (lib/a11y/modales.test.ts) lisait seulement que chaque
 * fenêtre appelait `usePiegeAFocus(` : la fiche de l'Album le passait alors
 * que sa fenêtre ne retenait rien. Ici, on regarde où est le focus — après
 * l'ouverture, après une tabulation, après une fuite. Audit d'accessibilité
 * du 20 novembre 2026.
 *
 * Le carton ne fait que ce dont le piège se sert : un arbre, `focus()` qui
 * annonce `focusin`, et une tabulation qui, si personne ne l'empêche, va à
 * l'élément suivant du document — comme le navigateur.
 */
class Element {
  enfants: Element[] = [];
  parent: Element | null = null;
  constructor(
    readonly doc: Document,
    readonly nom: string,
    readonly attributs: Record<string, string> = {},
    readonly focalisable = false,
  ) {}
  ajouter(...enfants: Element[]): this {
    for (const e of enfants) {
      e.parent = this;
      this.enfants.push(e);
    }
    return this;
  }
  contains(autre: Element | null): boolean {
    for (let n = autre; n; n = n.parent) if (n === this) return true;
    return false;
  }
  hasAttribute(nom: string): boolean {
    return nom in this.attributs;
  }
  closest(selecteur: string): Element | null {
    // Le piège ne demande que les fenêtres : aria-modal, ou un <dialog> ouvert.
    const estUneFenetre =
      (selecteur.includes("aria-modal") && this.attributs["aria-modal"] === "true") ||
      (selecteur.includes("dialog:modal") && this.nom === "dialog");
    return estUneFenetre ? this : (this.parent?.closest(selecteur) ?? null);
  }
  querySelectorAll(): Element[] {
    return this.enfants.flatMap((e) => [...(e.focalisable ? [e] : []), ...e.querySelectorAll()]);
  }
  focus(): void {
    this.doc.poserLeFocus(this);
  }
}

type Ecouteur = (e: { key?: string; shiftKey?: boolean; target?: Element; preventDefault(): void }) => void;

class Document {
  body = new Element(this, "body");
  activeElement: Element = this.body;
  private ecouteurs: Record<string, Ecouteur[]> = {};
  addEventListener(type: string, f: Ecouteur) {
    (this.ecouteurs[type] ??= []).push(f);
  }
  removeEventListener(type: string, f: Ecouteur) {
    this.ecouteurs[type] = (this.ecouteurs[type] ?? []).filter((g) => g !== f);
  }
  poserLeFocus(el: Element) {
    this.activeElement = el;
    for (const f of [...(this.ecouteurs.focusin ?? [])]) f({ target: el, preventDefault() {} });
  }
  tab(arriere = false) {
    let empeche = false;
    for (const f of [...(this.ecouteurs.keydown ?? [])]) f({ key: "Tab", shiftKey: arriere, target: this.activeElement, preventDefault: () => (empeche = true) });
    if (empeche) return;
    const tous = this.body.querySelectorAll();
    const i = tous.indexOf(this.activeElement);
    const suivant = arriere ? tous[i < 0 ? tous.length - 1 : i - 1] : tous[i + 1];
    if (suivant) suivant.focus();
  }
}

/** L'écran de l'Album, et la fiche d'un autocollant par-dessus. */
function album() {
  const doc = new Document();
  const bouton = (nom: string, attributs: Record<string, string> = {}) => new Element(doc, nom, attributs, true);
  const caseA = bouton("case A");
  const caseB = bouton("case B");
  const croix = bouton("croix");
  const lien = bouton("lien de la fiche");
  const fiche = new Element(doc, "fiche", { "aria-modal": "true" }).ajouter(croix, lien);
  doc.body.ajouter(new Element(doc, "main").ajouter(caseA, caseB), fiche);
  return { doc, caseA, caseB, croix, lien, fiche };
}

const armer = (fiche: Element, doc: Document) => armerLePiege(() => fiche as never, doc as never);

describe("le piège à focus", () => {
  it("fait entrer le focus dans la fenêtre à l'ouverture", () => {
    // La fiche de l'Album s'ouvrait le focus resté sur la case cliquée.
    const { doc, caseA, croix, fiche } = album();
    caseA.focus();
    armer(fiche, doc);
    assert.equal(doc.activeElement, croix);
  });

  it("entre par la cible que la fenêtre désigne à la manette", () => {
    const { doc, caseA, fiche } = album();
    const sur = new Element(doc, "choix sûr", { "data-gamepad-default": "" }, true);
    fiche.ajouter(sur);
    caseA.focus();
    armer(fiche, doc);
    assert.equal(doc.activeElement, sur);
  });

  it("laisse le focus que la fenêtre a déjà posé elle-même", () => {
    const { doc, lien, fiche } = album();
    lien.focus();
    armer(fiche, doc);
    assert.equal(doc.activeElement, lien);
  });

  it("ramène un focus parti derrière le voile", () => {
    const { doc, caseB, lien, fiche } = album();
    armer(fiche, doc);
    lien.focus();
    caseB.focus();
    assert.equal(doc.activeElement, lien, "il revient là où il était dans la fenêtre");
  });

  it("Tab depuis <body> entre dans la fenêtre, au lieu de parcourir l'écran caché", () => {
    // Le tuto, après « ‹ Retour » : le bouton disparaît sous le focus.
    const { doc, croix, lien, fiche } = album();
    armer(fiche, doc);
    doc.activeElement = doc.body;
    doc.tab();
    assert.equal(doc.activeElement, croix);
    doc.activeElement = doc.body;
    doc.tab(true);
    assert.equal(doc.activeElement, lien);
  });

  it("boucle aux deux bords", () => {
    const { doc, croix, lien, fiche } = album();
    armer(fiche, doc);
    doc.tab();
    assert.equal(doc.activeElement, lien);
    doc.tab();
    assert.equal(doc.activeElement, croix);
    doc.tab(true);
    assert.equal(doc.activeElement, lien);
  });

  it("ne reprend pas le focus à une autre fenêtre ouverte par-dessus", () => {
    // Sans cette garde, deux pièges se renverraient le focus sans fin.
    const { doc, fiche } = album();
    armer(fiche, doc);
    const quitter = new Element(doc, "continuer", {}, true);
    doc.body.ajouter(new Element(doc, "confirmation", { "aria-modal": "true" }).ajouter(quitter));
    quitter.focus();
    assert.equal(doc.activeElement, quitter);
  });

  it("une fois désarmé, ne retient plus rien", () => {
    const { doc, caseB, fiche } = album();
    const desarmer = armer(fiche, doc);
    desarmer();
    caseB.focus();
    assert.equal(doc.activeElement, caseB);
  });
});
