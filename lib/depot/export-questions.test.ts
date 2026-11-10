import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  BOM,
  depuisUneSauvegarde,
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

describe("le corpus d'une sauvegarde", () => {
  const TABLES = {
    document: [
      { id: "d1", title: "Storyboard" },
      { id: "d2", title: "Astronomie" },
    ],
    entity_type: [
      { id: "t1", slug: "cinema" },
      { id: "t2", slug: "technique" },
    ],
    document_type: [
      { document_id: "d1", type_id: "t1" },
      { document_id: "d1", type_id: "t2" },
      { document_id: "d2", type_id: "t9" },
    ],
    quiz_question: [
      {
        id: "q1",
        document_id: "d1",
        mode: "qcm",
        question: "Quelle suite de dessins ?",
        answer: "Storyboard",
        // La sauvegarde recopie la colonne : du JSON EN TEXTE, pas un tableau.
        choices: '["Storyboard","Moodboard"]',
        choice_notes: '{"Moodboard":"une planche d\'ambiance"}',
        fact_check: "verified",
        created_at: 1_761_609_600,
      },
      {
        id: "q2",
        document_id: "d2",
        mode: "libre",
        question: "Quelle étoile ?",
        answer: "Sirius",
        choices: null,
        created_at: 1_761_609_600,
      },
    ],
  };

  it("relit les colonnes gardées en texte JSON", () => {
    // Le piège : depuis une base vivante, `choices` est déjà un tableau ;
    // depuis une sauvegarde, c'est une chaîne. Sans cette relecture, le CSV
    // afficherait `["Storyboard","Moodboard"]` dans une cellule.
    const q = depuisUneSauvegarde(TABLES).find((x) => x.id === "q1");
    assert.deepEqual(q?.choix, ["Storyboard", "Moodboard"]);
    assert.deepEqual(q?.notesParChoix, { Moodboard: "une planche d'ambiance" });
  });

  it("prend les thèmes sur la fiche, et les joint", () => {
    const q = depuisUneSauvegarde(TABLES).find((x) => x.id === "q1");
    assert.equal(q?.themes, "cinema,technique");
    assert.equal(q?.fiche, "Storyboard");
  });

  it("ne garde pas un thème dont le type a disparu", () => {
    // d2 pointe sur un type absent de entity_type : une fiche sans thème
    // lisible vaut mieux qu'un identifiant brut dans la colonne.
    const q = depuisUneSauvegarde(TABLES).find((x) => x.id === "q2");
    assert.equal(q?.themes, null);
  });

  it("range par fiche puis par énoncé, et non par identifiant", () => {
    const ordre = depuisUneSauvegarde(TABLES).map((q) => q.id);
    // Entrées dans l'ordre inverse à dessein : sans tri, ce test ne pourrait
    // pas échouer — il est passé au vert une première fois pour cette raison.
    assert.deepEqual(ordre, ["q2", "q1"], "« Astronomie » passe avant « Storyboard »");
  });

  it("rend la date en jour, sans faire deviner un fuseau à un tableur", () => {
    const q = depuisUneSauvegarde(TABLES).find((x) => x.id === "q1");
    assert.match(q?.creeeLe ?? "", /^\d{4}-\d{2}-\d{2}$/);
  });

  it("laisse vide ce que la sauvegarde ne porte pas", () => {
    const q = depuisUneSauvegarde(TABLES).find((x) => x.id === "q2");
    assert.equal(q?.astuce, null);
    assert.equal(q?.choix, null);
    assert.equal(q?.verification, "");
  });
});
