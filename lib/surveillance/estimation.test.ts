import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { appelsDUnePartie, appelsDUneSeance, projectionDuMois, QUOTA_GRATUIT } from "./estimation";

/**
 * L'estimation des appels Vercel, tirée de ce que le jeu enregistre.
 *
 * Vercel ne donne l'historique de ses compteurs qu'avec une option payante
 * (mesure du 2 décembre 2026) : on reconstruit la consommation à partir des
 * parties et des séances, avec la cadence de chaque mode.
 */
describe("l'estimation des appels", () => {
  it("compte un relevé par seconde et par humain en Multijoueur classique, pas les bots", () => {
    const deux = appelsDUnePartie({ mode: "classique", humains: 2, questions: 5, chronoSecondes: 10 });
    const un = appelsDUnePartie({ mode: "classique", humains: 1, questions: 5, chronoSecondes: 10 });
    assert.equal(deux, 2 * un);
    // Cinq questions de dix secondes, lecture et projecteur compris : quelques minutes de relevés.
    assert.ok(un > 5 * 10 && un < 600, `${un}`);
  });

  it("coûte bien moins en Battle Royale, qui ne relève qu'aux charnières", () => {
    const royale = appelsDUnePartie({ mode: "royale", humains: 1, questions: 10, chronoSecondes: 15 });
    const classique = appelsDUnePartie({ mode: "classique", humains: 1, questions: 10, chronoSecondes: 15 });
    assert.ok(royale * 4 < classique, `${royale} contre ${classique}`);
  });

  it("compte une séance d'Entraînement par gestes, sans relevé continu", () => {
    assert.ok(appelsDUneSeance(10) < appelsDUnePartie({ mode: "classique", humains: 1, questions: 10, chronoSecondes: 15 }));
    assert.ok(appelsDUneSeance(10) >= 10 * 3);
  });

  it("projette le mois au rythme des jours écoulés", () => {
    assert.equal(projectionDuMois(100_000, 10, 30), 300_000);
    assert.equal(projectionDuMois(0, 1, 31), 0);
  });

  it("connaît le quota de l'offre gratuite", () => {
    assert.equal(QUOTA_GRATUIT.appels, 1_000_000);
  });
});
