import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { QUESTIONS_DESSINEES } from "@/lib/dessins/catalogue";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { decisionsDesLots, etapesDe, progression, type QuestionASituer, resteDemande } from "@/lib/debug/progression";

const aucune = { sansAstuce: new Set<string>(), dessinUtile: new Set<string>() };

const q = (id: string, plus: Partial<QuestionASituer> = {}): QuestionASituer => ({
  id,
  question: `Question ${id} ?`,
  mnemonic: "Une astuce.",
  aUneInformation: true,
  testee: true,
  ...plus,
});

describe("la progression du corpus", () => {
  it("compte une astuce faite, et une trop longue comme à reprendre", () => {
    assert.equal(etapesDe(q("a"), aucune).astuce, "faite");
    assert.equal(etapesDe(q("b", { mnemonic: "x".repeat(101) }), aucune).astuce, "a-faire");
    assert.equal(etapesDe(q("c", { mnemonic: "  " }), aucune).astuce, "a-faire");
  });

  it("tient pour faite une astuce absente quand un lot a décidé qu'aucune ne s'y prête", () => {
    const decisions = { ...aucune, sansAstuce: new Set(["vide"]) };
    assert.equal(etapesDe(q("vide", { mnemonic: null }), decisions).astuce, "faite");
    assert.equal(etapesDe(q("oubliee", { mnemonic: null }), decisions).astuce, "a-faire");
  });

  it("n'attend un dessin que si un lot l'a jugé utile", () => {
    const decisions = { ...aucune, dessinUtile: new Set(["utile"]) };
    assert.equal(etapesDe(q("utile"), decisions).dessin, "a-faire");
    assert.equal(etapesDe(q("quelconque"), decisions).dessin, "sans-objet");
    // Dessinée par son identifiant, ou par son énoncé (une question du catalogue entrée en base).
    const [id] = Object.keys(DESSIN_DU_CORPUS);
    assert.equal(etapesDe(q(id), { ...aucune, dessinUtile: new Set([id]) }).dessin, "faite");
    assert.equal(etapesDe(q("importee", { question: QUESTIONS_DESSINEES[0].question }), aucune).dessin, "faite");
  });

  it("additionne les étapes, liste ce qui reste, et ne compte complète qu'une question à qui rien ne manque", () => {
    const decisions = { sansAstuce: new Set<string>(), dessinUtile: new Set(["a-dessiner"]) };
    const p = progression(
      [q("prete"), q("a-dessiner"), q("sans-info", { aUneInformation: false }), q("pas-testee", { testee: false, mnemonic: null })],
      decisions,
    );
    assert.equal(p.questions, 4);
    assert.equal(p.completes, 1);
    assert.deepEqual(p.etapes.astuce, { faites: 3, restantes: ["pas-testee"] });
    assert.deepEqual(p.etapes.information, { faites: 3, restantes: ["sans-info"] });
    assert.deepEqual(p.etapes.dessin, { faites: 0, restantes: ["a-dessiner"] });
    assert.deepEqual(p.etapes.test, { faites: 3, restantes: ["pas-testee"] });
  });

  it("lit les décisions des lots d'astuces rendus", () => {
    const d = decisionsDesLots();
    assert.ok(d.sansAstuce.size > 0, "des astuces vides décidées");
    assert.ok(d.dessinUtile.size > 300, "les dessins jugés utiles");
    const avec = decisionsDesLots([
      {
        numero: 99,
        auteur: "test",
        entrees: [
          { id: "x", astuce: "", sansAstuce: "date", dessin: "utile", idee: "…" },
          // « possible » n'est pas une commande : le dessin n'y est pas attendu.
          { id: "y", astuce: "Une astuce.", dessin: "possible" },
        ],
      },
    ]);
    assert.deepEqual([[...avec.sansAstuce], [...avec.dessinUtile]], [["x"], ["x"]]);
  });

  it("ne liste que les étapes connues", () => {
    assert.equal(resteDemande("dessin"), "dessin");
    assert.equal(resteDemande("n-importe"), null);
    assert.equal(resteDemande(undefined), null);
  });
});
