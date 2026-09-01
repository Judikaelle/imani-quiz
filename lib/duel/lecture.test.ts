import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DUEL_LECTURE_MS,
  avanceeDeFrappe,
  caracteresTapes,
  chiffreDuDecompte,
  depuisDebutDeLecture,
  phaseDeQuestion,
} from "@/lib/duel/lecture";
import { DUEL_COUNTDOWN_SECONDS } from "@/lib/duel/queries";

/** L'avance que le serveur pose sur la première question. */
const AVANCE_PREMIERE = -(DUEL_COUNTDOWN_SECONDS * 1000 + DUEL_LECTURE_MS);

describe("phases d'une question — la lecture avant le chrono", () => {
  it("commence par le décompte, sur la première question seulement", () => {
    assert.equal(phaseDeQuestion(AVANCE_PREMIERE, true), "decompte");
    assert.equal(chiffreDuDecompte(AVANCE_PREMIERE, true), DUEL_COUNTDOWN_SECONDS);
  });

  it("enchaîne sur la lecture quand le décompte est fini", () => {
    assert.equal(phaseDeQuestion(-DUEL_LECTURE_MS, true), "lecture");
    assert.equal(chiffreDuDecompte(-DUEL_LECTURE_MS, true), 0);
    assert.equal(phaseDeQuestion(-1, true), "lecture");
  });

  it("ouvre les réponses à zéro, quand le chrono part", () => {
    assert.equal(phaseDeQuestion(0, true), "reponse");
    assert.equal(phaseDeQuestion(4_000, false), "reponse");
  });

  it("ne fait jamais clignoter un décompte entre deux questions", () => {
    // Le départ des questions suivantes est arrondi à la seconde supérieure :
    // leur avance dépasse le temps de lecture d'un peu moins d'une seconde.
    for (let avance = DUEL_LECTURE_MS; avance < DUEL_LECTURE_MS + 1000; avance += 50) {
      assert.equal(phaseDeQuestion(-avance, false), "lecture", `à -${avance} ms`);
      assert.equal(chiffreDuDecompte(-avance, false), 0);
    }
  });

  it("ramène la lecture à un temps qui part de zéro", () => {
    assert.equal(depuisDebutDeLecture(-DUEL_LECTURE_MS), 0);
    assert.equal(depuisDebutDeLecture(0), DUEL_LECTURE_MS);
  });
});

describe("frappe de l'énoncé", () => {
  const texte = "Quelle est la capitale de l'Australie ?";

  it("n'écrit rien avant le premier caractère", () => {
    assert.equal(caracteresTapes(texte, 0), 0);
  });

  it("a fini d'écrire avant que les propositions arrivent", () => {
    assert.equal(caracteresTapes(texte, DUEL_LECTURE_MS), texte.length);
  });

  it("avance sans jamais reculer ni dépasser", () => {
    let precedent = 0;
    for (let ms = 0; ms <= DUEL_LECTURE_MS; ms += 40) {
      const n = caracteresTapes(texte, ms);
      assert.ok(n >= precedent, `recul à ${ms} ms`);
      assert.ok(n <= texte.length);
      precedent = n;
    }
  });

  it("dit où en est la lettre qui s'écrit, pas seulement combien sont posées", () => {
    // C'est cette fraction qui lisse la frappe : sans elle, chaque lettre
    // surgit d'un coup et l'énoncé se lit par saccades.
    // Le rythme réel de ce texte : la fenêtre de frappe divisée par sa
    // longueur, plafonnée — les mêmes constantes que le module.
    const parCaractere = Math.min(110, (DUEL_LECTURE_MS - 900) / texte.length);
    const a = avanceeDeFrappe(texte, 200 + parCaractere * 3.5);
    assert.equal(a.ecrits, 3);
    assert.ok(a.fraction > 0.4 && a.fraction < 0.6, `fraction inattendue : ${a.fraction}`);
  });

  it("cesse de fractionner une fois l'énoncé posé", () => {
    const a = avanceeDeFrappe(texte, 10 * DUEL_LECTURE_MS);
    assert.equal(a.ecrits, texte.length);
    assert.equal(a.fraction, 1, "une lettre qui n'existe pas ne peut pas être à moitié écrite");
  });

  it("ne met pas une question courte au ralenti", () => {
    // Sans plafond par caractère, « Oui ? » s'étirerait sur toute la fenêtre.
    assert.equal(caracteresTapes("Oui ?", 200 + 5 * 110), 5);
  });
});
