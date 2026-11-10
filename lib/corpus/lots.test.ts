import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { QuestionDuCorpus } from "./csv";
import { besoin, lot, ordreDeTraitement, verifierLot } from "./lots";

const q = (id: string, niveau: QuestionDuCorpus["niveau"], mnemonic: string | null, extra: Partial<QuestionDuCorpus> = {}): QuestionDuCorpus => ({
  id,
  types: ["cg-histoire"],
  fiche: "",
  mode: "qcm",
  niveau,
  question: "?",
  choices: ["A", "B", "C", "D"],
  answer: "A",
  acceptedAnswers: null,
  choiceNotes: null,
  explanation: null,
  mnemonic,
  variantes: null,
  factCheck: "verified",
  factCheckNote: null,
  image: null,
  createdAt: null,
  ...extra,
});
const LONGUE = "x".repeat(101);

describe("besoin", () => {
  it("distingue l'absente, la trop longue et la bonne", () => {
    assert.equal(besoin({ mnemonic: null }), "sans-astuce");
    assert.equal(besoin({ mnemonic: "  " }), "sans-astuce");
    assert.equal(besoin({ mnemonic: LONGUE }), "trop-longue");
    assert.equal(besoin({ mnemonic: "x".repeat(100) }), null);
  });
});

describe("ordreDeTraitement", () => {
  it("met les faciles d'abord, puis sans astuce avant trop longue, et laisse les bonnes", () => {
    const corpus = [
      q("e1", "expert", null),
      q("m1", "moyen", LONGUE),
      q("f2", "facile", LONGUE),
      q("f1", "facile", null),
      q("ok", "facile", "Courte."),
      q("n1", null, null),
      q("m0", "moyen", null),
    ];
    assert.deepEqual(
      ordreDeTraitement(corpus).map((x) => x.id),
      ["f1", "f2", "m0", "m1", "e1", "n1"],
    );
  });

  it("ne garde que ce que le jeu tire : QCM de culture générale", () => {
    const corpus = [q("libre", "facile", null, { mode: "libre" }), q("hors", "facile", null, { types: ["concept"] }), q("bon", "facile", null)];
    assert.deepEqual(
      ordreDeTraitement(corpus).map((x) => x.id),
      ["bon"],
    );
  });
});

describe("lot", () => {
  const corpus = Array.from({ length: 7 }, (_, i) => q(`q${i}`, "facile", null));
  it("découpe dans l'ordre, sans chevauchement", () => {
    assert.deepEqual(lot(corpus, 1, 3).map((x) => x.id), ["q0", "q1", "q2"]);
    assert.deepEqual(lot(corpus, 3, 3).map((x) => x.id), ["q6"]);
    assert.deepEqual(lot(corpus, 4, 3), []);
  });
  it("refuse un numéro qui n'en est pas un", () => {
    assert.throws(() => lot(corpus, 0), /invalide/);
  });
});

describe("verifierLot", () => {
  const attendues = [q("a", "facile", null), q("b", "facile", LONGUE)];
  it("accepte un lot complet et propre", () => {
    assert.deepEqual(
      verifierLot(
        [
          { id: "a", astuce: "Courte.", dessin: "non" },
          { id: "b", astuce: "Plus courte.", dessin: "utile", idee: "Une carte." },
        ],
        attendues,
      ),
      [],
    );
  });
  it("dit chaque défaut", () => {
    const d = verifierLot(
      [
        { id: "a", astuce: "x".repeat(120), dessin: "utile" },
        { id: "zz", astuce: "Ok.", dessin: "non" },
      ],
      attendues,
    );
    assert.equal(d.length, 4);
    assert.match(d.join("\n"), /120 caractères/);
    assert.match(d.join("\n"), /sans idée/);
    assert.match(d.join("\n"), /zz : n'est pas dans ce lot/);
    assert.match(d.join("\n"), /b : manquante/);
  });
});
