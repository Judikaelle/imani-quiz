import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DUEL_LECTURE_MS,
  FRAPPE_MAX_MS,
  LECTURE_PAUSE_MS,
  avanceeDeFrappe,
  caracteresTapes,
  chiffreDuDecompte,
  depuisDebutDeLecture,
  frappeDe,
  lectureDe,
  phaseDeQuestion,
} from "@/lib/duel/lecture";
import { DUEL_COUNTDOWN_SECONDS } from "@/lib/duel/queries";

/** L'avance que le serveur pose sur la première question. */
const AVANCE_PREMIERE = -(DUEL_COUNTDOWN_SECONDS * 1000 + DUEL_LECTURE_MS);

describe("phases d'une question — la lecture avant le chrono", () => {
  it("commence par le décompte, sur la première question seulement", () => {
    assert.equal(phaseDeQuestion(AVANCE_PREMIERE, true, DUEL_LECTURE_MS), "decompte");
    assert.equal(chiffreDuDecompte(AVANCE_PREMIERE, true, DUEL_LECTURE_MS), DUEL_COUNTDOWN_SECONDS);
  });

  it("enchaîne sur la lecture quand le décompte est fini", () => {
    assert.equal(phaseDeQuestion(-DUEL_LECTURE_MS, true, DUEL_LECTURE_MS), "lecture");
    assert.equal(chiffreDuDecompte(-DUEL_LECTURE_MS, true, DUEL_LECTURE_MS), 0);
    assert.equal(phaseDeQuestion(-1, true, DUEL_LECTURE_MS), "lecture");
  });

  it("ouvre les réponses à zéro, quand le chrono part", () => {
    assert.equal(phaseDeQuestion(0, true, DUEL_LECTURE_MS), "reponse");
    assert.equal(phaseDeQuestion(4_000, false, DUEL_LECTURE_MS), "reponse");
  });

  it("ne fait jamais clignoter un décompte entre deux questions", () => {
    // Le départ des questions suivantes est arrondi à la seconde supérieure :
    // leur avance dépasse le temps de lecture d'un peu moins d'une seconde.
    for (let avance = DUEL_LECTURE_MS; avance < DUEL_LECTURE_MS + 1000; avance += 50) {
      assert.equal(phaseDeQuestion(-avance, false, DUEL_LECTURE_MS), "lecture", `à -${avance} ms`);
      assert.equal(chiffreDuDecompte(-avance, false, DUEL_LECTURE_MS), 0);
    }
  });

  it("ramène la lecture à un temps qui part de zéro", () => {
    assert.equal(depuisDebutDeLecture(-DUEL_LECTURE_MS, DUEL_LECTURE_MS), 0);
    assert.equal(depuisDebutDeLecture(0, DUEL_LECTURE_MS), DUEL_LECTURE_MS);
  });
});

describe("le rythme d'une question suit sa longueur", () => {
  const courte = "Qui a peint la Joconde ?";
  const longue =
    "Quel résultat de logique mathématique énonce qu'il n'existe aucun ensemble dont le cardinal soit strictement " +
    "compris entre celui des entiers naturels et celui des nombres réels, une question dont Gödel puis Cohen ont " +
    "montré qu'elle était indécidable dans le système d'axiomes usuel ?";

  it("laisse plus de temps à une question plus longue", () => {
    // Trois secondes pour tout le monde, c'était trop pour une question d'une
    // ligne et pas assez pour une de six : on y mesurait la vitesse de
    // lecture, pas le savoir.
    assert.ok(lectureDe(longue) > lectureDe(courte), "la longue devrait durer plus longtemps");
    assert.ok(frappeDe(courte) < frappeDe(longue));
  });

  it("borne la question fleuve, pour qu'elle ne retienne pas l'écran", () => {
    assert.equal(frappeDe("x".repeat(10_000)), FRAPPE_MAX_MS);
  });

  it("laisse deux secondes entre la dernière lettre et les propositions", () => {
    // C'est le temps de relire l'énoncé en entier : la frappe le fait
    // découvrir, cette pause le fait comprendre.
    for (const texte of [courte, longue, "Oui ?"]) {
      const finDeLaFrappe = lectureDe(texte) - LECTURE_PAUSE_MS;
      assert.equal(
        caracteresTapes(texte, finDeLaFrappe),
        texte.length,
        `« ${texte.slice(0, 20)}… » n'est pas fini quand la pause commence`,
      );
      assert.ok(
        caracteresTapes(texte, finDeLaFrappe - 60) < texte.length,
        "la frappe se termine bien à la fin de sa fenêtre, pas avant",
      );
    }
  });

  it("ouvre les réponses exactement à la fin de la pause", () => {
    // Le serveur date le départ à `lectureDe` dans le futur : le temps écoulé
    // vaut donc zéro à cet instant précis, et c'est là que le chrono part.
    const lecture = lectureDe(longue);
    assert.equal(phaseDeQuestion(-1, false, lecture), "lecture");
    assert.equal(phaseDeQuestion(0, false, lecture), "reponse");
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
    // Le rythme réel de ce texte : sa fenêtre de frappe divisée par sa
    // longueur, plafonnée — les mêmes constantes que le module.
    const parCaractere = Math.min(110, frappeDe(texte) / texte.length);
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
