import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { COLONNES, lireCsv, lireNotes, questionsDuCsv } from "./csv";

const ENTETE = `﻿${COLONNES.join(";")}`;
const ligne = (cellules: Partial<Record<(typeof COLONNES)[number], string>>) =>
  COLONNES.map((c) => {
    const v = cellules[c] ?? "";
    return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  }).join(";");

const QCM = {
  id: "q1",
  thèmes: "cg-geographie,concept",
  fiche: "Canberra",
  mode: "qcm",
  difficulté: "facile",
  énoncé: "Quelle est la capitale de l'Australie ?",
  choix: "Canberra | Sydney | Melbourne | Perth",
  réponse: "Canberra",
  vérification: "verified",
  "créée le": "2026-08-17",
};

describe("lireCsv", () => {
  it("lit guillemets doublés, séparateurs et retours à la ligne dans une cellule", () => {
    assert.deepEqual(lireCsv('a;"b ; ""c""\nd";e\r\nf;g;h\n'), [
      ["a", 'b ; "c"\nd', "e"],
      ["f", "g", "h"],
    ]);
  });

  it("retire le BOM de tête", () => {
    assert.deepEqual(lireCsv("﻿id;x"), [["id", "x"]]);
  });

  it("refuse un fichier coupé au milieu d'une cellule", () => {
    assert.throws(() => lireCsv('a;"b\nc'), /tronqué/);
  });
});

describe("lireNotes", () => {
  it("reconnaît une proposition qui contient elle-même une flèche", () => {
    const propositions = ["6 CO2 + 6 H2O → glucose", "glucose → 6 CO2", "eau", "air"];
    const notes = lireNotes("glucose → 6 CO2 → C'est l'inverse.\neau → Il manque le CO2.", propositions);
    assert.deepEqual(notes, { "glucose → 6 CO2": "C'est l'inverse.", eau: "Il manque le CO2." });
  });

  it("préfère la plus longue quand une proposition, suivie de la flèche, en commence une autre", () => {
    // « glucose → 6 CO2 → … » commence aussi par « glucose → » : la note irait
    // à « glucose », amputée de son début, si la plus courte passait d'abord.
    assert.deepEqual(lireNotes("glucose → 6 CO2 → C'est l'inverse.", ["glucose", "glucose → 6 CO2", "eau", "air"]), {
      "glucose → 6 CO2": "C'est l'inverse.",
    });
  });

  it("refuse une note qui ne nomme aucune proposition", () => {
    assert.throws(() => lireNotes("Rome → Non.", ["Paris", "Lyon"]), /sans proposition/);
  });
});

describe("questionsDuCsv", () => {
  it("relit une question dans la forme du corpus", () => {
    const csv = [
      ENTETE,
      ligne({ ...QCM, "notes par choix": "Sydney → La plus peuplée.\nPerth → Trop à l'ouest.", explication: "Choisie en 1908.\n\nSource : https://fr.wikipedia.org/wiki/Canberra" }),
    ].join("\r\n");
    const { questions, erreurs } = questionsDuCsv(csv);
    assert.deepEqual(erreurs, []);
    assert.deepEqual(questions[0], {
      id: "q1",
      types: ["cg-geographie", "concept"],
      fiche: "Canberra",
      mode: "qcm",
      niveau: "facile",
      question: "Quelle est la capitale de l'Australie ?",
      choices: ["Canberra", "Sydney", "Melbourne", "Perth"],
      answer: "Canberra",
      acceptedAnswers: null,
      choiceNotes: { Sydney: "La plus peuplée.", Perth: "Trop à l'ouest." },
      explanation: "Choisie en 1908.\n\nSource : https://fr.wikipedia.org/wiki/Canberra",
      mnemonic: null,
      variantes: null,
      factCheck: "verified",
      factCheckNote: null,
      image: null,
      createdAt: "2026-08-17",
    });
  });

  it("lit une question libre et ses réponses acceptées, sans niveau", () => {
    const csv = [ENTETE, ligne({ ...QCM, mode: "libre", difficulté: "", choix: "", réponse: "1968", "réponses acceptées": "avril 1968 | 68" })].join("\n");
    const [q] = questionsDuCsv(csv).questions;
    assert.equal(q.choices, null);
    assert.equal(q.niveau, null);
    assert.deepEqual(q.acceptedAnswers, ["avril 1968", "68"]);
  });

  it("écarte et nomme une ligne illisible, sans arrêter les autres", () => {
    const csv = [ENTETE, ligne({ ...QCM, id: "faux", réponse: "Brisbane" }), ligne(QCM), ligne({ ...QCM, difficulté: "absurde" })].join("\n");
    const { questions, erreurs } = questionsDuCsv(csv);
    assert.deepEqual(
      questions.map((q) => q.id),
      ["q1"],
    );
    assert.equal(erreurs.length, 2);
    assert.match(erreurs[0], /ligne 2 \(faux\) : la réponse/);
    assert.match(erreurs[1], /ligne 4 \(q1\) : identifiant en double/);
  });

  it("refuse un export qui a changé de forme", () => {
    assert.throws(() => questionsDuCsv("id;mode\nq1;qcm"), /Colonnes absentes de l'export : thèmes/);
  });
});
