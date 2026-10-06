import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES_DE_DOUTE, DOUTES, type Doute, doutesDe, filtreDeDouteDemande, placeDansSonLot, questionsEnDoute } from "./doutes";
import { LOTS } from "./lots";

describe("les doutes laissés par les lots", () => {
  it("portent chacun sur une question d'un lot", () => {
    // Un identifiant mal recopié ne filtrerait rien, et sans bruit : la
    // question resterait pas sûre sans que personne ne la voie jamais.
    for (const d of DOUTES) assert.ok(placeDansSonLot(d.question), `${d.question} n'est dans aucun lot`);
  });

  it("ont une catégorie connue et un motif, une fois par question et par catégorie", () => {
    const vus = new Set<string>();
    for (const d of DOUTES) {
      assert.ok(CATEGORIES_DE_DOUTE.includes(d.categorie), `${d.question} : catégorie « ${d.categorie} »`);
      // Le motif se lit sur la fiche, sans le rapport sous les yeux : une
      // phrase, pas un paragraphe.
      assert.ok(d.motif.trim().length > 0, `${d.question} : motif vide`);
      assert.ok(d.motif.length <= 220, `${d.question} : motif de ${d.motif.length} caractères`);
      const cle = `${d.question} · ${d.categorie}`;
      assert.ok(!vus.has(cle), `${cle} en double`);
      vus.add(cle);
    }
  });
});

describe("le filtre des questions pas sûres", () => {
  const doutes: Doute[] = [
    { question: "a", categorie: "a-trancher", motif: "Refaite de fond en comble." },
    { question: "a", categorie: "date", motif: "Un record." },
    { question: "b", categorie: "date", motif: "Un palmarès." },
  ];

  it("rend chaque question une fois, de la catégorie demandée ou de toutes", () => {
    assert.deepEqual(questionsEnDoute("pas-sures", doutes), ["a", "b"]);
    assert.deepEqual(questionsEnDoute("a-trancher", doutes), ["a"]);
    assert.deepEqual(questionsEnDoute("date", doutes), ["a", "b"]);
    assert.deepEqual(
      doutesDe("a", doutes).map((d) => d.categorie),
      ["a-trancher", "date"],
    );
  });

  it("ignore un filtre inconnu de l'adresse", () => {
    assert.equal(filtreDeDouteDemande("n-importe-quoi"), null);
    assert.equal(filtreDeDouteDemande(undefined), null);
    assert.equal(filtreDeDouteDemande("date"), "date");
  });

  it("retrouve le numéro d'une question dans le rapport de son lot", () => {
    assert.deepEqual(placeDansSonLot(LOTS[0].questions[1]), { lot: "Lot 1", n: 2 });
    assert.deepEqual(placeDansSonLot(LOTS[11].questions[25]), { lot: "Lot 12", n: 26 });
    assert.equal(placeDansSonLot("hors-de-tout-lot"), null);
  });
});
