import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Release } from "@/lib/changelog";
import { journalDuChantier } from "./journal";

const journal: Release[] = [
  {
    version: "2.0.1",
    date: "2026-12-14",
    pousseur: "Pierre",
    title: "Coulisses seules",
    entries: [{ kind: "changement", text: "Un garde du hook", coulisses: true }],
  },
  {
    version: "2.0.0",
    date: "2026-12-13",
    heure: "10:00",
    pousseur: "Tony",
    title: "Mêlée",
    entries: [
      { kind: "ajout", text: "Un écran" },
      { kind: "correctif", text: "Un test réparé", coulisses: true },
    ],
  },
];

const versions = (r: Release[]) => r.map((x) => `${x.version}:${x.entries.length}`);

describe("le journal du chantier", () => {
  it("montre tout, coulisses comprises, quand rien n'est choisi", () => {
    assert.deepEqual(versions(journalDuChantier(journal, { natures: new Set(), coulisses: true })), ["2.0.1:1", "2.0.0:2"]);
  });

  it("masque les coulisses, et la livraison qui n'avait qu'elles", () => {
    assert.deepEqual(versions(journalDuChantier(journal, { natures: new Set(), coulisses: false })), ["2.0.0:1"]);
  });

  it("trie par nature, après les coulisses", () => {
    assert.deepEqual(versions(journalDuChantier(journal, { natures: new Set(["correctif"]), coulisses: true })), ["2.0.0:1"]);
    assert.deepEqual(versions(journalDuChantier(journal, { natures: new Set(["correctif"]), coulisses: false })), []);
  });
});
