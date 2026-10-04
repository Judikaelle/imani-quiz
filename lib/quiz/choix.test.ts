import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { choixRecevable, LONGUEUR_MAX_D_UNE_REPONSE } from "@/lib/quiz/choix";

const QCM = { mode: "qcm" as const, choices: ["Sydney", "Melbourne", "Canberra", "Perth"] };
const LIBRE = { mode: "libre" as const, choices: null };

describe("un choix qu'on a pu faire à l'écran", () => {
  it("en QCM, l'une des propositions, et rien d'autre", () => {
    // La révélation d'une royale fait une tuile par choix distinct : un texte
    // inventé s'affichait sur les cinquante écrans.
    assert.equal(choixRecevable(QCM, "Canberra"), true);
    assert.equal(choixRecevable(QCM, "Bienvenue sur ma chaîne"), false);
    assert.equal(choixRecevable(QCM, "canberra"), false, "la proposition telle qu'affichée, pas une variante");
  });

  it("en réponse libre, un texte de longueur raisonnable", () => {
    assert.equal(choixRecevable(LIBRE, "Toulouse"), true);
    assert.equal(choixRecevable(LIBRE, "x".repeat(LONGUEUR_MAX_D_UNE_REPONSE)), true);
    // Jusqu'ici, rien ne bornait ce texte que la limite du corps d'une action
    // serveur — un mégaoctet, écrit en base et dans chaque sauvegarde.
    assert.equal(choixRecevable(LIBRE, "x".repeat(LONGUEUR_MAX_D_UNE_REPONSE + 1)), false);
  });

  it("une chaîne, pas ce qu'un appel fait à la main voudrait y glisser", () => {
    assert.equal(choixRecevable(LIBRE, 42), false);
    assert.equal(choixRecevable(LIBRE, { toString: () => "Toulouse" }), false);
    assert.equal(choixRecevable(QCM, null), false);
  });
});
