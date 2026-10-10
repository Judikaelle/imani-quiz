import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  changementsEntre,
  estVerifieeALaMain,
  type EtatQuestion,
  LONGUEUR_MAX_ASTUCE,
  lireSaisie,
  noteALaMain,
  resumerRetouche,
  type Saisie,
  valider,
  versionDe,
} from "./retouche-regles";

const QCM: EtatQuestion = {
  mode: "qcm",
  question: "Quelle est la capitale de l'Australie ?",
  answer: "Canberra",
  choices: ["Canberra", "Sydney", "Melbourne", "Perth"],
  choiceNotes: { Melbourne: "Siège du Parlement de 1901 à 1927." },
  acceptedAnswers: null,
  explanation: "Un compromis entre Sydney et Melbourne.",
  mnemonic: "Ni Sydney ni Melbourne.",
  difficulty: "facile",
  variantes: null,
};

/** La saisie qui reproduit exactement QCM — chaque test n'en change qu'un trait. */
function saisieDe(etat: EtatQuestion, retouche: Partial<Saisie> = {}): Saisie {
  const choix = etat.choices ?? [];
  return {
    question: etat.question,
    propositions: [...choix],
    bonne: choix.indexOf(etat.answer),
    notes: choix.map((c) => etat.choiceNotes?.[c] ?? ""),
    reponse: etat.mode === "libre" ? etat.answer : "",
    acceptees: etat.acceptedAnswers ?? [],
    explication: etat.explanation ?? "",
    astuce: etat.mnemonic ?? "",
    niveau: etat.difficulty ?? "",
    variantes: etat.variantes ?? [],
    ...retouche,
  };
}

function valide(resultat: ReturnType<typeof valider>): EtatQuestion {
  assert.ok("etat" in resultat, `refusée : ${"erreurs" in resultat ? resultat.erreurs.join(" ; ") : ""}`);
  return resultat.etat;
}

describe("la saisie d'une retouche", () => {
  it("rend l'état tel quel quand rien ne change", () => {
    const etat = valide(valider(saisieDe(QCM), QCM.mode));
    assert.deepEqual(changementsEntre(QCM, etat), {});
  });

  it("nettoie les blancs et vide ce qui est vide", () => {
    const etat = valide(
      valider(saisieDe(QCM, { question: "  Quelle est la capitale de l'Australie ?  ", explication: "   ", astuce: "" }), "qcm"),
    );
    assert.equal(etat.question, "Quelle est la capitale de l'Australie ?");
    assert.equal(etat.explanation, null);
    assert.equal(etat.mnemonic, null);
  });

  it("fait de la proposition cochée la bonne réponse", () => {
    const etat = valide(valider(saisieDe(QCM, { bonne: 2 }), "qcm"));
    assert.equal(etat.answer, "Melbourne");
    // La note de la bonne réponse n'a plus de sens : elle dit pourquoi
    // une proposition est fausse.
    assert.equal(etat.choiceNotes?.Melbourne, undefined);
  });

  it("fait suivre sa note à une proposition renommée", () => {
    const etat = valide(
      valider(saisieDe(QCM, { propositions: ["Canberra", "Sydney", "Melbourne (Victoria)", "Perth"] }), "qcm"),
    );
    assert.deepEqual(etat.choiceNotes, { "Melbourne (Victoria)": "Siège du Parlement de 1901 à 1927." });
    assert.deepEqual(Object.keys(changementsEntre(QCM, etat)).sort(), ["choiceNotes", "choices"]);
  });

  it("refuse une question sans énoncé", () => {
    const r = valider(saisieDe(QCM, { question: "   " }), "qcm");
    assert.ok("erreurs" in r);
  });

  it("refuse deux propositions identiques, ou une vide", () => {
    assert.ok("erreurs" in valider(saisieDe(QCM, { propositions: ["Canberra", "Sydney", "sydney ", "Perth"] }), "qcm"));
    assert.ok("erreurs" in valider(saisieDe(QCM, { propositions: ["Canberra", "Sydney", "", "Perth"] }), "qcm"));
  });

  it("refuse un QCM qui n'a pas quatre propositions", () => {
    assert.ok("erreurs" in valider(saisieDe(QCM, { propositions: ["Canberra", "Sydney", "Perth"], notes: ["", "", ""] }), "qcm"));
  });

  it("refuse une bonne réponse qui n'est pas une des propositions", () => {
    assert.ok("erreurs" in valider(saisieDe(QCM, { bonne: 4 }), "qcm"));
    assert.ok("erreurs" in valider(saisieDe(QCM, { bonne: -1 }), "qcm"));
  });

  it("refuse une astuce trop longue pour sa carte", () => {
    const astuce = "a".repeat(LONGUEUR_MAX_ASTUCE + 1);
    assert.ok("erreurs" in valider(saisieDe(QCM, { astuce }), "qcm"));
  });

  it("accepte les trois niveaux, et l'absence de niveau", () => {
    assert.equal(valide(valider(saisieDe(QCM, { niveau: "expert" }), "qcm")).difficulty, "expert");
    assert.equal(valide(valider(saisieDe(QCM, { niveau: "" }), "qcm")).difficulty, null);
    assert.ok("erreurs" in valider(saisieDe(QCM, { niveau: "difficile" as Saisie["niveau"] }), "qcm"));
  });

  it("garde une variante par ligne, sans les vides", () => {
    const etat = valide(valider(saisieDe(QCM, { variantes: ["  Capitale australienne ?", "", " "] }), "qcm"));
    assert.deepEqual(etat.variantes, ["Capitale australienne ?"]);
  });

  it("corrige une question libre par sa réponse et ses formes acceptées", () => {
    const libre: EtatQuestion = { ...QCM, mode: "libre", choices: null, choiceNotes: null, answer: "Canberra", acceptedAnswers: ["Canberra ACT"] };
    const etat = valide(valider(saisieDe(libre, { reponse: " Canberra ", acceptees: ["Canberra ACT", "canberra act", ""] }), "libre"));
    assert.equal(etat.answer, "Canberra");
    assert.deepEqual(etat.acceptedAnswers, ["Canberra ACT"]);
    assert.equal(etat.choices, null);
    assert.ok("erreurs" in valider(saisieDe(libre, { reponse: "  " }), "libre"));
  });
});

describe("ce que le formulaire envoie", () => {
  it("se relit champ par champ", () => {
    const f = new FormData();
    f.set("question", "Q ?");
    ["A", "B", "C", "D"].forEach((p, i) => f.set(`proposition-${i}`, p));
    f.set("bonne", "1");
    f.set("note-2", "Pas celle-ci.");
    f.set("explication", "E.");
    f.set("astuce", "M.");
    f.set("niveau", "moyen");
    f.set("variantes", "V1\nV2\n");
    const s = lireSaisie(f);
    assert.deepEqual(s.propositions, ["A", "B", "C", "D"]);
    assert.equal(s.bonne, 1);
    assert.deepEqual(s.notes, ["", "", "Pas celle-ci.", ""]);
    assert.equal(s.niveau, "moyen");
    assert.deepEqual(s.variantes, ["V1", "V2", ""]);
  });
});

describe("les retours à la ligne", () => {
  it("se relisent comme ceux de la base, pas comme ceux du navigateur", () => {
    // Un formulaire envoie ses zones de texte en CRLF. Sans cette relecture,
    // toute explication de deux paragraphes passait pour retouchée — vu au
    // premier essai dans le navigateur — et s'écrivait en CRLF chez Hyphe.
    const f = new FormData();
    f.set("question", "Première ligne ?\r\nSeconde");
    f.set("explication", "Un compromis.\r\n\r\nSource : https://fr.wikipedia.org/wiki/Canberra");
    f.set("variantes", "V1\r\nV2");
    const s = lireSaisie(f);
    assert.equal(s.question, "Première ligne ?\nSeconde");
    assert.equal(s.explication, "Un compromis.\n\nSource : https://fr.wikipedia.org/wiki/Canberra");
    assert.deepEqual(s.variantes, ["V1", "V2"]);

    const etat: EtatQuestion = { ...QCM, explanation: "Un compromis.\n\nSource : https://fr.wikipedia.org/wiki/Canberra" };
    const relue = valide(valider({ ...saisieDe(etat), explication: s.explication }, "qcm"));
    assert.deepEqual(changementsEntre(etat, relue), {});
  });
});

describe("la version d'une question", () => {
  it("change quand un seul champ change, et pas autrement", () => {
    assert.equal(versionDe(QCM), versionDe({ ...QCM }));
    assert.notEqual(versionDe(QCM), versionDe({ ...QCM, mnemonic: "Autre." }));
    assert.notEqual(versionDe(QCM), versionDe({ ...QCM, difficulty: "moyen" }));
  });

  it("ne dépend pas de l'ordre des notes", () => {
    const a = { ...QCM, choiceNotes: { Sydney: "x", Perth: "y" } };
    const b = { ...QCM, choiceNotes: { Perth: "y", Sydney: "x" } };
    assert.equal(versionDe(a), versionDe(b));
  });
});

describe("l'historique d'une fiche", () => {
  it("dit les champs par leur nom d'écran", () => {
    assert.deepEqual(
      resumerRetouche({ question: { avant: "a", apres: "b" }, mnemonic: { avant: null, apres: "Un crochet." } }),
      ["énoncé", "astuce"],
    );
  });

  it("dit la levée d'un signalement d'un mot, et non par les colonnes qu'elle écrit", () => {
    // C'est ce que leverSignalement consigne : deux colonnes hors du
    // formulaire, qui s'affichaient « factCheck, factCheckNote ».
    assert.deepEqual(
      resumerRetouche({
        factCheck: { avant: "flagged", apres: "unverified" },
        factCheckNote: { avant: "À relire : …", apres: null },
      }),
      ["signalement de Hyphe levé"],
    );
  });

  it("dit une vérification à la main d'un mot, et les champs retouchés avec", () => {
    assert.deepEqual(
      resumerRetouche({
        mnemonic: { avant: "a", apres: "b" },
        verifieeALaMain: { avant: null, apres: true },
        factCheck: { avant: "unverified", apres: "verified" },
        factCheckNote: { avant: null, apres: "Vérifiée à la main par Pierre…" },
      }),
      ["astuce", "vérifiée à la main"],
    );
  });
});

describe("la note d'une vérification à la main", () => {
  const LE_10 = new Date("2026-10-10T12:00:00Z");

  it("dit qui et quand, en tête, et garde la note d'avant avec ses sources", () => {
    const note = noteALaMain("pierre", LE_10, "Confirmée sur l'article.\nSource : https://fr.wikipedia.org/wiki/Canberra");
    assert.equal(
      note,
      "Vérifiée à la main par Pierre, le 10 octobre 2026, dans Debug › Corpus.\n\nConfirmée sur l'article.\nSource : https://fr.wikipedia.org/wiki/Canberra",
    );
    assert.equal(estVerifieeALaMain(note), true);
    assert.equal(estVerifieeALaMain("Confirmée sur l'article."), false);
    assert.equal(estVerifieeALaMain(null), false);
  });

  it("remplace l'en-tête d'une vérification précédente au lieu de s'empiler", () => {
    const premiere = noteALaMain("tony", new Date("2026-10-08T12:00:00Z"), "Source : https://exemple.org");
    const seconde = noteALaMain("pierre", LE_10, premiere);
    assert.equal(seconde, "Vérifiée à la main par Pierre, le 10 octobre 2026, dans Debug › Corpus.\n\nSource : https://exemple.org");
  });

  it("tient seule quand il n'y avait pas de note", () => {
    assert.equal(noteALaMain("pierre", LE_10, null), "Vérifiée à la main par Pierre, le 10 octobre 2026, dans Debug › Corpus.");
  });
});
