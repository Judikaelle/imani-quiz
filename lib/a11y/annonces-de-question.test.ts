import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { annonceDeQuestion, annonceDuTourDeRoyale, annonceDuVerdict } from "./annonces-de-question";

const Q = { numero: 2, total: 5, enonce: "Quelle est la capitale de l'Australie ?", propositions: ["Sydney", "Canberra", "Melbourne", "Perth"] };

describe("l'arrivée d'une question, à l'oreille", () => {
  it("dit le numéro et l'énoncé dès la lecture", () => {
    // Le défaut : la question arrivait sans un mot, et l'énoncé n'existait
    // qu'en copie sr-only qu'il fallait aller chercher, chrono lancé.
    const texte = annonceDeQuestion({ ...Q, phase: "lecture" });
    assert.match(texte, /Question 2 sur 5/);
    assert.match(texte, /capitale de l'Australie/);
  });

  it("dit les propositions quand le chrono part, dans l'ordre de l'écran", () => {
    const texte = annonceDeQuestion({ ...Q, phase: "reponse" });
    assert.match(texte, /chrono part/);
    assert.match(texte, /Sydney, Canberra, Melbourne, Perth/);
  });

  it("dit qu'il faut écrire quand il n'y a pas de propositions", () => {
    const texte = annonceDeQuestion({ ...Q, propositions: null, phase: "reponse" });
    assert.match(texte, /écris ta réponse/);
    assert.doesNotMatch(texte, /Propositions/);
  });

  it("se tait pendant le décompte, qui a son propre son", () => {
    assert.equal(annonceDeQuestion({ ...Q, phase: "decompte" }), "");
  });

  it("change de texte à chaque phase, sans quoi la région vivante ne dirait rien", () => {
    // Une région vivante n'annonce que ce qui CHANGE : deux phases au même
    // texte, et la seconde passerait sous silence.
    const lecture = annonceDeQuestion({ ...Q, phase: "lecture" });
    const reponse = annonceDeQuestion({ ...Q, phase: "reponse" });
    assert.notEqual(lecture, reponse);
  });

  it("se passe du total quand le mode n'en a pas", () => {
    const texte = annonceDeQuestion({ ...Q, total: undefined, phase: "lecture" });
    assert.match(texte, /^Question 2\. /);
  });
});

describe("le verdict de l'Entraînement, à l'oreille", () => {
  it("dit juste et les points", () => {
    assert.equal(annonceDuVerdict({ correct: true, horsDelai: false, gagne: 12, bonneReponse: "Canberra" }), "Juste, plus 12 points.");
  });

  it("dit raté, les points, et la bonne réponse", () => {
    // Raté ne suffit pas : c'est la bonne réponse qu'on est venu apprendre.
    const texte = annonceDuVerdict({ correct: false, horsDelai: false, gagne: 2, bonneReponse: "Canberra" });
    assert.match(texte, /^Raté, plus 2 points\./);
    assert.match(texte, /La bonne réponse : Canberra/);
  });

  it("dit trop tard, et une perte en moins plutôt qu'un signe", () => {
    // « −3 » se lit « tiret trois » ou rien du tout selon le lecteur d'écran.
    const texte = annonceDuVerdict({ correct: false, horsDelai: true, gagne: -3, bonneReponse: "Canberra" });
    assert.match(texte, /^Trop tard, moins 3 points\./);
    assert.doesNotMatch(texte, /−|-3/);
  });

  it("accorde point au singulier", () => {
    assert.equal(annonceDuVerdict({ correct: true, horsDelai: false, gagne: 1, bonneReponse: "x" }), "Juste, plus 1 point.");
    assert.equal(annonceDuVerdict({ correct: true, horsDelai: false, gagne: 0, bonneReponse: "x" }), "Juste, plus 0 point.");
  });
});

/*
 * LA TRAPPE DE LA ROYALE, À L'OREILLE. La région vivante ne disait que mon
 * sort ; la bonne réponse, le « Le savais-tu ? » et l'astuce n'existaient
 * qu'en sr-only dans la scène, hors de toute région vivante — on ne les
 * entendait qu'en allant les chercher pendant ses 25 secondes. Relevé par
 * l'audit d'accessibilité du 20 novembre 2026.
 */
describe("le tour de la royale, à l'oreille", () => {
  const MOT = { info: "Canberra a été bâtie pour départager Sydney et Melbourne", astuce: "CANberra : on CAN pas choisir." };
  const base = { enLice: 7, mesVies: 2, solution: "Canberra", mot: MOT };

  it("dit mon sort, puis la bonne réponse, le « Le savais-tu ? » et l'astuce", () => {
    const texte = annonceDuTourDeRoyale({ ...base, sort: { juste: false, elimineIci: false, spectateur: false } });
    assert.equal(
      texte,
      "Tu perds une vie. Il t'en reste 2. La bonne réponse : Canberra. Le savais-tu ? Canberra a été bâtie pour départager Sydney et Melbourne. Pour s'en souvenir : CANberra : on CAN pas choisir.",
    );
  });

  it("dit la bonne réponse à qui regarde, sans lui prêter de vie perdue", () => {
    const texte = annonceDuTourDeRoyale({ ...base, mot: null, sort: { juste: false, elimineIci: false, spectateur: true } });
    assert.equal(texte, "La bonne réponse : Canberra.");
    assert.equal(annonceDuTourDeRoyale({ ...base, mot: null, sort: null }), "La bonne réponse : Canberra.");
  });

  it("garde les sorts d'avant", () => {
    assert.match(annonceDuTourDeRoyale({ ...base, sort: { juste: true, elimineIci: false, spectateur: false } }), /^Bonne réponse\. Il reste 7 en lice\./);
    assert.match(annonceDuTourDeRoyale({ ...base, sort: { juste: false, elimineIci: true, spectateur: false } }), /^Tu sors du jeu\./);
  });
});

describe("la royale branche son annonce", () => {
  // Le calcul est testé plus haut ; ceci vérifie qu'il est celui que dit la
  // région vivante, et que la trappe ne le double pas en sr-only.
  const lire = (chemin: string) => readFileSync(join(import.meta.dirname, "..", "..", chemin), "utf8");

  it("dit le tour par annonceDuTourDeRoyale, et une seule fois", () => {
    assert.match(lire("components/royale/royale-play.tsx"), /annonceDuTourDeRoyale\(/);
    assert.doesNotMatch(lire("components/royale/trappe-de-royale.tsx"), /className="sr-only">La bonne réponse/);
  });
});

describe("l'annonce de la royale en anglais", () => {
  const en = dictionnaire("en");
  const base = { enLice: 7, mesVies: 2, solution: "Canberra", mot: null };

  it("dit mon sort puis la bonne réponse, sans une phrase française", () => {
    assert.equal(
      annonceDuTourDeRoyale({ ...base, sort: { juste: false, elimineIci: false, spectateur: false } }, en),
      "You lose a life. 2 left. The right answer: Canberra.",
    );
    assert.equal(annonceDuTourDeRoyale({ ...base, sort: { juste: true, elimineIci: false, spectateur: false } }, en), "Right answer. 7 still in. The right answer: Canberra.");
    assert.match(annonceDuTourDeRoyale({ ...base, sort: { juste: false, elimineIci: true, spectateur: false } }, en), /^You're out\./);
  });

  it("met le rang en ordinal anglais", () => {
    assert.equal(en.royale.fin.tuFinis(2, 50), "You finish 2nd out of 50.");
    assert.equal(en.royale.fin.tuFinis(11, 50), "You finish 11th out of 50.");
    assert.equal(en.royale.fin.tuFinis(23, 50), "You finish 23rd out of 50.");
  });
});

describe("les annonces de l'Entraînement en anglais", () => {
  const en = dictionnaire("en");

  it("annonce la question, puis les propositions", () => {
    assert.match(annonceDeQuestion({ ...Q, phase: "lecture" }, en), /^Question 2 of 5\. /);
    assert.match(annonceDeQuestion({ ...Q, phase: "reponse" }, en), /The timer starts\. Choices: /);
    assert.equal(annonceDeQuestion({ ...Q, phase: "decompte" }, en), "");
  });

  it("dit le verdict, ses points au singulier ou au pluriel, et la bonne réponse", () => {
    assert.equal(annonceDuVerdict({ correct: true, horsDelai: false, gagne: 12, bonneReponse: "Canberra" }, en), "Right, plus 12 points.");
    assert.equal(annonceDuVerdict({ correct: true, horsDelai: false, gagne: 1, bonneReponse: "x" }, en), "Right, plus 1 point.");
    assert.equal(
      annonceDuVerdict({ correct: false, horsDelai: true, gagne: -3, bonneReponse: "Canberra" }, en),
      "Too late, minus 3 points. The right answer: Canberra.",
    );
  });
});
