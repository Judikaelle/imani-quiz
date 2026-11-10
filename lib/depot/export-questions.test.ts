import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOM,
  champCsv,
  COLONNES,
  enCsv,
  enJson,
  listeLisible,
  nomDExport,
  notesLisibles,
  type QuestionExportee,
} from "@/lib/depot/export-questions";

const QUESTION: QuestionExportee = {
  id: "q1",
  themes: "cinema,technique",
  fiche: "Storyboard",
  mode: "qcm",
  difficulte: "moyen",
  enonce: "Comment appelle-t-on la suite de dessins ?",
  choix: ["Storyboard", "Moodboard", "Découpage", "Synopsis"],
  reponse: "Storyboard",
  reponsesAcceptees: null,
  notesParChoix: { Moodboard: "une planche d'ambiance, pas un déroulé" },
  explication: "Plan par plan, avant le tournage.",
  astuce: null,
  variantes: null,
  verification: "verified",
  noteDeVerification: null,
  image: null,
  creeeLe: "2026-10-28",
};

describe("une cellule de CSV", () => {
  it("laisse le texte nu quand rien ne l'exige", () => {
    assert.equal(champCsv("Storyboard"), "Storyboard");
  });

  it("entoure de guillemets dès qu'un point-virgule traîne", () => {
    // Le cas qui casse tout en silence : sans guillemets, le tableur voit
    // deux colonnes là où il y a une phrase, et décale toute la ligne.
    assert.equal(champCsv("Lequel ; celui-ci"), '"Lequel ; celui-ci"');
  });

  it("double les guillemets internes", () => {
    assert.equal(champCsv('Il dit "oui"'), '"Il dit ""oui"""');
  });

  it("protège un retour à la ligne", () => {
    assert.equal(champCsv("une ligne\nune autre"), '"une ligne\nune autre"');
  });

  it("protège une espace au bord, que le tableur mangerait", () => {
    assert.equal(champCsv(" Storyboard "), '" Storyboard "');
  });

  it("rend une cellule vide pour ce qui manque", () => {
    assert.equal(champCsv(null), "");
    assert.equal(champCsv(undefined), "");
  });
});

describe("les listes dans une cellule", () => {
  it("sépare les choix d'une barre", () => {
    assert.equal(listeLisible(["a", "b"]), "a | b");
  });

  it("rend vide pour une liste absente ou vide", () => {
    assert.equal(listeLisible(null), "");
    assert.equal(listeLisible([]), "");
  });

  it("écrit chaque note par choix sur sa ligne", () => {
    assert.equal(notesLisibles({ a: "non", b: "non plus" }), "a → non\nb → non plus");
  });

  it("rend vide quand aucune note n'est écrite", () => {
    assert.equal(notesLisibles(null), "");
  });
});

describe("le corpus en CSV", () => {
  it("commence par la marque d'octets qu'Excel attend", () => {
    // Sans elle, « é » s'affiche « Ã© » — et on ne s'en aperçoit qu'une fois
    // le fichier envoyé.
    assert.ok(enCsv([]).startsWith(BOM));
  });

  it("porte l'en-tête même sans une seule question", () => {
    const lignes = enCsv([]).slice(BOM.length).trimEnd().split("\r\n");
    assert.equal(lignes.length, 1);
    assert.equal(lignes[0].split(";")[0], "id");
  });

  it("écrit une ligne par question, et autant de colonnes que d'en-têtes", () => {
    const texte = enCsv([QUESTION]);
    const lignes = texte.slice(BOM.length).trimEnd().split("\r\n");
    assert.equal(lignes.length, 2);
    assert.equal(lignes[0].split(";").length, COLONNES.length);
  });

  it("aplatit les choix et les notes dans leurs cellules", () => {
    const texte = enCsv([QUESTION]);
    assert.ok(texte.includes("Storyboard | Moodboard | Découpage | Synopsis"));
    assert.ok(texte.includes("Moodboard → une planche d'ambiance, pas un déroulé"));
  });

  it("termine ses lignes en CRLF", () => {
    assert.ok(enCsv([QUESTION]).endsWith("\r\n"));
  });
});

describe("le corpus en JSON", () => {
  it("garde les listes comme listes, là où le CSV les aplatit", () => {
    const relu = JSON.parse(enJson([QUESTION])) as QuestionExportee[];
    assert.deepEqual(relu[0].choix, ["Storyboard", "Moodboard", "Découpage", "Synopsis"]);
    assert.deepEqual(relu[0].notesParChoix, { Moodboard: "une planche d'ambiance, pas un déroulé" });
  });
});

describe("le nom du fichier", () => {
  it("porte le jour, pas l'instant", () => {
    assert.equal(nomDExport(new Date("2026-11-10T22:30:00Z"), "csv"), "questions-2026-11-10.csv");
  });
});
