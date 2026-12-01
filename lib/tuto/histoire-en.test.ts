import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { creerMoteur } from "@/components/tuto/moteur";
import { figureTiree } from "@/lib/figure/figure";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { baremeDuTuto } from "./parcours";

/**
 * Un élément de page en carton : juste ce que le moteur du tuto touche quand
 * il pose une carte de question. Le tuto des points s'arrêtait net en anglais
 * à la scène « repondre » — les `choix` fusionnés étaient devenus un objet
 * `{0:…,1:…}`, et `carteQuestion` appelait `choix.map`.
 */
function element(): Record<string, unknown> {
  const enfants: unknown[] = [];
  return {
    children: enfants,
    style: { setProperty() {} },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    dataset: {},
    innerHTML: "",
    className: "",
    append: (...e: unknown[]) => enfants.push(...e),
    appendChild: (e: unknown) => enfants.push(e),
    setAttribute() {},
    querySelector: () => element(),
    querySelectorAll: () => [],
    addEventListener() {},
    getBoundingClientRect: () => ({ x: 0, y: 0, left: 0, top: 0, width: 0, height: 0 }),
  };
}

describe("le tuto des points en anglais", () => {
  const histoire = dictionnaire("en").multi.tuto.histoire;

  it("garde les propositions de la scène « repondre » en tableau", () => {
    assert.ok(Array.isArray(histoire.repondre.choix), `choix : ${JSON.stringify(histoire.repondre.choix)}`);
  });

  it("pose ses questions d'illustration en anglais, comme l'aperçu des Options", () => {
    const fr = dictionnaire("fr");
    const en = dictionnaire("en");
    for (const scene of ["repondre", "yeuxFermes", "temps"] as const) {
      assert.notEqual(en.multi.tuto.histoire[scene].enonce, fr.multi.tuto.histoire[scene].enonce, scene);
      assert.match(en.multi.tuto.histoire[scene].enonce, /^[A-Z][^«»]*\?$/, scene);
    }
    assert.notEqual(en.options.animations.questionDApercu, fr.options.animations.questionDApercu);
  });

  it("pose la carte de question sans lever", () => {
    const avant = (globalThis as { document?: unknown }).document;
    (globalThis as { document?: unknown }).document = { createElement: () => element(), documentElement: element() };
    try {
      const m = creerMoteur({
        scene: element() as unknown as HTMLElement,
        lu: element() as unknown as HTMLElement,
        figure: figureTiree("joueur:test"),
        nom: "test",
        bareme: baremeDuTuto(),
        textes: histoire,
      });
      const q = m.carteQuestion(element() as unknown as HTMLElement, histoire.repondre.enonce, histoire.repondre.choix);
      assert.equal(q.tuiles.length, 4);
    } finally {
      (globalThis as { document?: unknown }).document = avant;
    }
  });
});
