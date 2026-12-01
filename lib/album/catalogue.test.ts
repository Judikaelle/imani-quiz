import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { QuestionAuProjecteur, ReponseVue } from "@/lib/multi/reveal";
import { type AutocollantGagne, albumDe, autocollantsDeLaPartie, CAPACITE_DE_L_ALBUM, CATALOGUE, nouveautesDe, succesDe } from "./catalogue";

const juste = (ms: number): ReponseVue => ({ correct: true, choice: "A", ms, confidence: "medium" });
const faux = (choice: string, confidence: ReponseVue["confidence"] = "medium"): ReponseVue => ({ correct: false, choice, ms: 4_000, confidence });

function question(id: string, reponses: Record<string, ReponseVue>, cumul: Record<string, number>, vitesse: string | null = null): QuestionAuProjecteur {
  return { questionId: id, answer: "A", choices: ["A", "B", "C", "D"], reponses, points: {}, cumul, vitesse };
}

const titres = (l: { titre: string }[]) => l.map((g) => g.titre).sort();

describe("ce qu'une partie a donné à chacun", () => {
  const joueurs = ["ana", "bob", "cyd"];
  const recap = [question("q1", { ana: juste(2_000), bob: faux("B", "certain"), cyd: faux("B") }, { ana: 10, bob: 0, cyd: 0 }, "ana")];

  it("les vedettes à la leur, le troupeau à chaque personne de la majorité", () => {
    // Ana seule à trouver : « Envers et contre tous » — le point de vitesse
    // ne lui donne pas un second autocollant, une vedette n'en porte qu'un.
    assert.deepEqual(titres(autocollantsDeLaPartie(recap, joueurs, [], "ana")), ["Envers et contre tous"]);
    // Bob et Cyd sur la même mauvaise réponse ; Bob y avait tout misé.
    assert.deepEqual(titres(autocollantsDeLaPartie(recap, joueurs, [], "bob")), ["Le troupeau", "Pari perdu"]);
    assert.deepEqual(titres(autocollantsDeLaPartie(recap, joueurs, [], "cyd")), ["Le troupeau"]);
  });

  it("ce qui tombe sur l'énoncé, à toute la table qui a répondu", () => {
    const carton = [question("q2", { ana: juste(2_000), bob: juste(3_000) }, { ana: 10, bob: 8 })];
    assert.ok(titres(autocollantsDeLaPartie(carton, ["ana", "bob", "cyd"], [], "bob")).includes("Carton plein"));
    // Cyd n'a pas répondu : l'énoncé ne lui colle rien.
    assert.deepEqual(autocollantsDeLaPartie(carton, ["ana", "bob", "cyd"], [], "cyd"), []);
  });

  it("le mouvement du classement, à qui l'a fait", () => {
    const quatre = ["ana", "bob", "cyd", "dee"];
    const suite = [
      question("q1", { ana: juste(1_000), bob: juste(2_000), cyd: faux("B"), dee: faux("C") }, { ana: 10, bob: 5, cyd: 0, dee: 0 }),
      question("q2", { dee: juste(1_000), ana: faux("B"), bob: faux("C"), cyd: faux("D") }, { ana: 10, bob: 5, cyd: 0, dee: 20 }),
    ];
    assert.ok(titres(autocollantsDeLaPartie(suite, quatre, [], "dee")).includes("Remontada"));
  });
});

const gagne = (titre: string, rarete: AutocollantGagne["rarete"], partieId: string, quand: number, theme: string | null = null): AutocollantGagne => ({
  titre,
  rarete,
  partieId,
  questionId: `${partieId}-q`,
  quand,
  theme,
});

describe("l'album", () => {
  it("compte les cases remplies, une par autocollant et par rareté", () => {
    const album = albumDe([
      gagne("Éclair", "commune", "p1", 1, "cg-histoire"),
      gagne("Éclair", "commune", "p2", 2, "cg-histoire"),
      gagne("Éclair", "legendaire", "p2", 2, "cg-sport"),
      gagne("Pari perdu", "foil", "p3", 3),
    ]);
    assert.equal(CAPACITE_DE_L_ALBUM, 40);
    assert.equal(album.remplies, 3);
    const eclair = album.cases.find((c) => c.entree.titre === "Éclair")!;
    assert.deepEqual([eclair.total, eclair.plusRare, eclair.premiere?.partieId, eclair.derniere?.partieId], [3, "legendaire", "p1", "p2"]);
    assert.deepEqual(eclair.matiere, { theme: "cg-histoire", fois: 2 });
    assert.deepEqual(album.parRarete, { commune: 1, foil: 1, holo: 0, legendaire: 1 });
    assert.equal(album.cases.length, CATALOGUE.length);
  });

  it("dit ce qu'une partie a ajouté, et ce qui était nouveau", () => {
    const gagnes = [
      gagne("Éclair", "commune", "p1", 1),
      gagne("Éclair", "commune", "p2", 2),
      gagne("Éclair", "foil", "p2", 2),
      gagne("Éclair", "foil", "p2", 2),
    ];
    assert.deepEqual(
      nouveautesDe(gagnes, "p2").map((n) => n.nouveau),
      [false, true, false],
    );
  });
});

describe("les succès", () => {
  it("se datent de la partie qui les a fait atteindre, et ne se perdent pas", () => {
    const succes = succesDe([gagne("Éclair", "commune", "p1", 100), gagne("Hécatombe", "legendaire", "p2", 200)]);
    const shiny = succes.find((s) => s.id === "premier-shiny")!;
    assert.deepEqual([shiny.progres, shiny.objectif, shiny.atteintLe], [1, 1, 200]);
    const dix = succes.find((s) => s.id === "les-dix")!;
    assert.deepEqual([dix.progres, dix.atteintLe], [2, null]);
  });

  it("disent ce qui les rapproche le plus", () => {
    const page = succesDe([gagne("Remontada", "commune", "p1", 1), gagne("Remontada", "holo", "p2", 2)]).find((s) => s.id === "page-complete")!;
    assert.deepEqual([page.progres, page.detail], [2, { code: "titre", titre: "Remontada" }]);
  });
});
