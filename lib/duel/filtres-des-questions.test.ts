import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { filtreDe, gardeDuFiltre } from "./filtres-des-questions";

const quand = new Date(0);
const trouvee = { ratees: 0, derniere: { choice: "A", correct: true, confidence: null, quand }, derniereErreur: null };
const rattrapee = { ratees: 1, derniere: { choice: "A", correct: true, confidence: null, quand }, derniereErreur: { choice: "B", confidence: "certain" as const, note: null } };
const aRevoir = { ratees: 2, derniere: { choice: "B", correct: false, confidence: "low" as const, quand }, derniereErreur: { choice: "B", confidence: "low" as const, note: null } };

describe("les filtres de l'onglet Questions", () => {
  it("l'adresse choisit le filtre, et un filtre inconnu ouvre « Toutes »", () => {
    assert.equal(filtreDe("ratees"), "ratees");
    assert.equal(filtreDe("n'importe quoi"), "toutes");
    assert.equal(filtreDe(undefined), "toutes");
  });

  it("Mes erreurs garde les questions ratées une fois au moins, rattrapées comprises", () => {
    assert.deepEqual([trouvee, rattrapee, aRevoir].map((q) => gardeDuFiltre(q, "ratees")), [false, true, true]);
  });

  it("À revoir ne garde que celles dont la dernière rencontre est fausse", () => {
    assert.deepEqual([trouvee, rattrapee, aRevoir].map((q) => gardeDuFiltre(q, "a-revoir")), [false, false, true]);
  });

  it("Annoncées haut regarde la certitude de la dernière erreur", () => {
    assert.deepEqual([trouvee, rattrapee, aRevoir].map((q) => gardeDuFiltre(q, "assurees")), [false, true, false]);
  });
});
