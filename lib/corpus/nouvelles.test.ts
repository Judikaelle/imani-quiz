import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defautsDe, defautsDuLot, type NouvelleQuestion, sourcesDe, type TraductionDeNouvelle } from "./nouvelles";

const anglaise = (extra: Partial<TraductionDeNouvelle> = {}): TraductionDeNouvelle => ({
  statut: "traduite",
  enonce: "In which city did the Stonewall riots break out?",
  reponse: "New York",
  choix: ["New York", "San Francisco", "Los Angeles", "Chicago"],
  notesParChoix: { "San Francisco": "Note.", "Los Angeles": "Note.", Chicago: "Note." },
  explication: "At the Stonewall Inn, in June 1969.",
  astuce: "A short hook.",
  ...extra,
});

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
  traductions: { en: anglaise(), es: anglaise() },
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

describe("les traductions", () => {
  // Sans elle, la question ne sort jamais dans une partie de cette langue —
  // et rien ne le dit : son corpus rétrécirait à chaque lot.
  it("est exigée", () => {
    contient(defautsDe(bonne({ traductions: {} as never })), "pas de traduction en en");
    contient(defautsDe(bonne({ traductions: { en: anglaise() } as never })), "pas de traduction en es");
  });

  it("doit être prête, pas « à adapter »", () => {
    contient(defautsDe(bonne({ traductions: { en: anglaise({ statut: "a-adapter", raison: "jeu de mots" }), es: anglaise() } })), "jeu de mots");
  });

  it("garde quatre propositions, la bonne d'abord, une note par mauvaise", () => {
    contient(defautsDe(bonne({ traductions: { en: anglaise({ reponse: "Chicago" }), es: anglaise() } })), "en tête");
    contient(defautsDe(bonne({ traductions: { en: anglaise({ choix: ["New York", "Boston", "Chicago"] }), es: anglaise() } })), "3 propositions");
    contient(defautsDe(bonne({ traductions: { en: anglaise({ notesParChoix: { "San Francisco": "N.", "Los Angeles": "N." } }), es: anglaise() } })), "en : pas de note pour « Chicago »");
  });

  it("a son explication et son astuce", () => {
    contient(defautsDe(bonne({ traductions: { en: anglaise({ explication: "" }), es: anglaise() } })), "en : pas d'explication");
    contient(defautsDe(bonne({ traductions: { en: anglaise({ astuce: null }), es: anglaise() } })), "en : pas d'astuce");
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
