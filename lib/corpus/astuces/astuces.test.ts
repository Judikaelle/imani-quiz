import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { type AstuceRendue, type AvisVerifie, defautsDeLAnglais, defautsDeLAvis } from "../lots";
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

describe("l'anglais d'un avis", () => {
  /*
   * Suivre un avis réécrit l'astuce française. Sans son anglais à côté, la
   * partie en anglais gardait l'astuce d'avant — celle que l'avis venait
   * d'écarter, ou aucune — et rien ne le disait.
   */
  const avis: AvisVerifie = { decision: "corrigee", astuce: "La neuve.", pourquoi: "Faux.", sources: ["https://a.org/x", "https://b.org/y"], par: "Claude", le: "2026-12-06" };
  const entree = (plus: Partial<AstuceRendue> = {}): AstuceRendue => ({ id: "q1", astuce: "Celle du lot.", dessin: "non", avis, ...plus });

  it("est demandé pour l'astuce qu'un avis corrige", () => {
    assert.ok(defautsDeLAnglais(entree()).some((d) => d.includes("anglais")));
    assert.deepEqual(defautsDeLAnglais(entree({ avis: { ...avis, anglais: { astuce: "The new one." } } })), []);
  });

  it("et pour celle du lot, quand l'avis la garde, explication comprise", () => {
    const gardee: AvisVerifie = { ...avis, decision: "gardee", astuce: undefined };
    assert.ok(defautsDeLAnglais(entree({ avis: gardee, information: "Un corps." })).length === 2);
    assert.deepEqual(defautsDeLAnglais(entree({ avis: { ...gardee, anglais: { astuce: "The lot's.", information: "A body." } }, information: "Un corps." })), []);
  });

  it("n'est pas demandé quand l'avis écarte, ou conseille de n'écrire aucune astuce", () => {
    assert.deepEqual(defautsDeLAnglais(entree({ avis: { ...avis, decision: "ecartee", sources: [] } })), []);
    assert.deepEqual(defautsDeLAnglais(entree({ avis: { ...avis, astuce: "" } })), []);
  });

  it("tient dans les cent caractères, comme le français", () => {
    assert.ok(defautsDeLAnglais(entree({ avis: { ...avis, anglais: { astuce: "x".repeat(101) } } })).some((d) => d.includes("101")));
  });

  it("accompagne chaque avis des lots rendus", () => {
    const defauts = LOTS_D_ASTUCES.flatMap((l) => l.entrees.flatMap((e) => defautsDeLAnglais(e).map((d) => `lot ${l.numero}, ${e.id.slice(0, 8)} : ${d}`)));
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
