import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { type AvisVerifie, defautsDeLAvis } from "../lots";
import { LOTS_D_ASTUCES } from "./index";

/**
 * Un lot rendu que Debug › Astuces ne connaît pas attendrait une relecture que
 * personne ne pourrait faire, et le script d'application ne le trouverait pas.
 */
describe("les lots d'astuces rendus", () => {
  it("sont tous connus de Debug › Astuces", () => {
    const fichiers = readdirSync(join("lib", "corpus", "astuces"))
      .map((f) => /^lot-(\d+)\.json$/.exec(f)?.[1])
      .filter((n): n is string => Boolean(n))
      .map(Number)
      .sort((a, b) => a - b);
    assert.deepEqual(
      LOTS_D_ASTUCES.map((l) => l.numero),
      fichiers,
    );
  });

  it("ne portent jamais deux fois la même question", () => {
    const vues = new Map<string, number>();
    for (const l of LOTS_D_ASTUCES) {
      for (const e of l.entrees) {
        assert.equal(vues.get(e.id), undefined, `${e.id} est dans le lot ${vues.get(e.id)} et dans le lot ${l.numero}`);
        vues.set(e.id, l.numero);
      }
    }
  });

  it("ne portent que des avis bien formés", () => {
    const defauts = LOTS_D_ASTUCES.flatMap((l) => l.entrees.flatMap((e) => (e.avis ? defautsDeLAvis(e.avis).map((d) => `lot ${l.numero}, ${e.id.slice(0, 8)} : ${d}`) : [])));
    assert.deepEqual(defauts, []);
  });
});

describe("l'avis d'une vérification", () => {
  const bon: AvisVerifie = { decision: "corrigee", astuce: "Une astuce juste.", pourquoi: "Le fait était faux.", sources: ["https://a.org/x", "https://b.org/y"], par: "Claude", le: "2026-12-05" };

  it("passe quand il est complet", () => {
    assert.deepEqual(defautsDeLAvis(bon), []);
  });

  it("porte toujours une liste de sources, même vide pour une écartée", () => {
    const sansSources = { ...bon, decision: "ecartee", sources: undefined } as unknown as AvisVerifie;
    assert.equal(defautsDeLAvis(sansSources).length, 1);
    assert.deepEqual(defautsDeLAvis({ ...bon, decision: "ecartee", sources: [] }), []);
  });

  it("dit pourquoi, et contre deux sources différentes quand il garde ou corrige", () => {
    assert.ok(defautsDeLAvis({ ...bon, pourquoi: " " }).some((d) => d.includes("pourquoi")));
    assert.ok(defautsDeLAvis({ ...bon, sources: ["https://a.org/x"] }).some((d) => d.includes("deux sources")));
    assert.ok(defautsDeLAvis({ ...bon, sources: ["https://a.org/x", "https://a.org/x"] }).some((d) => d.includes("deux sources")));
    assert.deepEqual(defautsDeLAvis({ ...bon, decision: "ecartee", astuce: undefined, sources: [] }), []);
  });

  it("garde une astuce conseillée sous cent caractères, et une décision connue", () => {
    assert.ok(defautsDeLAvis({ ...bon, astuce: "x".repeat(101) }).some((d) => d.includes("101")));
    assert.ok(defautsDeLAvis({ ...bon, decision: "peut-etre" as never }).some((d) => d.includes("décision")));
    assert.ok(defautsDeLAvis({ ...bon, astuce: undefined }).some((d) => d.includes("corrigée sans astuce")));
  });
});
