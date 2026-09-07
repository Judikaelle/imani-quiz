import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { useTestDb } from "@/lib/test-support/db";

/**
 * L'entraînement pour un compte de démonstration.
 *
 * Le compte « demo » est partagé entre testeurs et **ne touche jamais
 * quiz_question** : son pool est écrit en dur dans lib/duel/demo-questions.ts.
 * C'est ce qui permet de faire tourner tout le jeu sans accès au corpus de
 * Hyphe — le démarrage rapide du README repose entièrement dessus — et c'est
 * aussi ce qui garantit qu'un testeur de passage ne consomme pas les vraies
 * questions.
 *
 * La base de contenu est laissée vide ici, exprès : c'est l'état d'un dépôt
 * fraîchement cloné. Une séance qui la lirait n'aurait aucune question.
 */
let cleanup: () => void;
before(async () => {
  ({ cleanup } = await useTestDb());
});
after(() => cleanup());

describe("une séance ouverte par un compte de démonstration", () => {
  it("tire ses questions du pool local, sans base de contenu", async () => {
    const { creerSeance, lireSeance } = await import("./queries");
    const { id } = await creerSeance("demo:Lea|aaa111", { count: 5, theme: null });

    const etat = await lireSeance(id, "demo:Lea|aaa111");
    assert.ok(etat, "la séance devrait être lisible");
    assert.equal(etat.total, 5);
    assert.ok(etat.question, "la première question devrait être servie");
    assert.ok((etat.question.choices ?? []).length > 1, "un QCM a plusieurs propositions");
  });

  it("ignore la matière demandée plutôt que de rendre une séance vide", async () => {
    // Le pool de démonstration n'est pas thématisé. Le duel laisse déjà tomber
    // le thème dans ce cas au lieu de lever une erreur ; une séance qui
    // échouerait sur « Sciences » serait un cul-de-sac pour le testeur.
    const { creerSeance, lireSeance } = await import("./queries");
    const { id } = await creerSeance("demo:Lea|aaa111", { count: 3, theme: "sciences" });
    const etat = await lireSeance(id, "demo:Lea|aaa111");
    assert.equal(etat?.total, 3);
    assert.equal(etat?.theme, null, "aucune matière ne doit être annoncée");
  });
});
