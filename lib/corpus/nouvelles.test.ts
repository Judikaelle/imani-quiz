import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defautsDe, defautsDuLot, type NouvelleQuestion, sourcesDe } from "./nouvelles";

const bonne = (extra: Partial<NouvelleQuestion> = {}): NouvelleQuestion => ({
  id: "0f1e2d3c-4b5a-4968-8776-655443322110",
  theme: "cg-histoire",
  question: "Dans quelle ville les émeutes de Stonewall ont-elles éclaté ?",
  choices: ["New York", "San Francisco", "Los Angeles", "Chicago"],
  answer: "New York",
  choiceNotes: { "San Francisco": "Note.", "Los Angeles": "Note.", Chicago: "Note." },
  explanation: "Au Stonewall Inn, en juin 1969.\n\nSource : https://fr.wikipedia.org/wiki/A ; https://www.britannica.com/b",
  mnemonic: "Une astuce courte.",
  difficulty: "facile",
  factCheckNote: "Vérifiée contre deux sources.",
  ...extra,
});

const contient = (defauts: string[], morceau: string) =>
  assert.ok(defauts.some((x) => x.includes(morceau)), `attendu « ${morceau} » dans ${JSON.stringify(defauts)}`);

describe("defautsDe", () => {
  it("laisse passer une question complète", () => {
    assert.deepEqual(defautsDe(bonne()), []);
  });

  it("exige deux sources différentes à la fin de l'explication", () => {
    contient(defautsDe(bonne({ explanation: "Texte.\n\nSource : https://fr.wikipedia.org/wiki/A" })), "deux sources");
    contient(defautsDe(bonne({ explanation: "Texte.\n\nSource : https://a.org/x ; https://a.org/x" })), "même adresse");
    contient(defautsDe(bonne({ explanation: "\n\nSource : https://a.org/x ; https://b.org/y" })), "que ses sources");
  });

  it("refuse une proposition de plus de soixante caractères", () => {
    const longue = "x".repeat(61);
    const q = bonne({ choices: ["New York", longue, "Los Angeles", "Chicago"], choiceNotes: { [longue]: "N.", "Los Angeles": "N.", Chicago: "N." } });
    contient(defautsDe(q), "61 caractères");
  });

  it("refuse une bonne réponse qui se reconnaît à sa longueur", () => {
    const r = "Le 17 mai 1990, l'OMS retire l'homosexualité";
    const q = bonne({ choices: [r, "Stonewall", "Pays-Bas", "Milk"], answer: r, choiceNotes: { Stonewall: "N.", "Pays-Bas": "N.", Milk: "N." } });
    contient(defautsDe(q), "se reconnaît à sa longueur");
  });

  it("ne juge pas la longueur sur de petits écarts", () => {
    const q = bonne({ choices: ["Sappho", "Io", "Hé", "Ra"], answer: "Sappho", choiceNotes: { Io: "N.", "Hé": "N.", Ra: "N." } });
    assert.deepEqual(defautsDe(q), []);
  });

  it("veut la bonne réponse en premier, et une note par mauvaise", () => {
    contient(defautsDe(bonne({ answer: "Chicago" })), "première proposition");
    contient(defautsDe(bonne({ choiceNotes: { "San Francisco": "N.", "Los Angeles": "N." } })), "pas de note pour « Chicago »");
    contient(defautsDe(bonne({ choiceNotes: { "San Francisco": "N.", "Los Angeles": "N.", Chicago: "N.", "New York": "N." } })), "n'est pas une mauvaise");
  });

  it("exige l'astuce, le niveau, un thème cg-* et la note de vérification", () => {
    contient(defautsDe(bonne({ mnemonic: "" })), "pas d'astuce");
    contient(defautsDe(bonne({ mnemonic: "x".repeat(101) })), "astuce de 101");
    contient(defautsDe(bonne({ difficulty: "" as never })), "niveau");
    contient(defautsDe(bonne({ theme: "histoire" })), "cg-*");
    contient(defautsDe(bonne({ factCheckNote: " " })), "note de vérification");
    contient(defautsDe(bonne({ id: "fiertes-01" })), "UUID");
  });
});

describe("defautsDuLot", () => {
  it("signale un identifiant ou un énoncé en double", () => {
    const d = defautsDuLot([bonne(), bonne()]);
    contient(d, "identifiant en double");
    contient(d, "énoncé en double");
  });
});

describe("sourcesDe", () => {
  it("rend les deux adresses", () => {
    assert.deepEqual(sourcesDe(bonne().explanation), ["https://fr.wikipedia.org/wiki/A", "https://www.britannica.com/b"]);
  });
});
