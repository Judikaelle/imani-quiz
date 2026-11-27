import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { QUESTIONS_DESSINEES, TOUS_LES_DESSINS } from "@/lib/dessins/catalogue";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { DESSIN_DE_LA_QUESTION } from "@/lib/dessins/par-question";
import { type QuestionDeLaBase, revueDesDessins } from "@/lib/debug/revue-des-dessins";

const question = (q: Partial<QuestionDeLaBase> & { id: string; question: string }): QuestionDeLaBase => ({
  choices: ["A", "B", "C", "D"],
  answer: "A",
  explanation: null,
  mnemonic: null,
  ...q,
});

const toutes = (r: ReturnType<typeof revueDesDessins>) => [...r.corpus, ...r.catalogue, ...r.demo];

describe("Debug › Dessins", () => {
  it("montre chaque question de la table du corpus, même quand la base ne l'a pas", () => {
    // Le jeu local et les parcours tournent sur une base de vingt questions :
    // la revue doit quand même montrer les deux cents dessins.
    const r = revueDesDessins([]);
    assert.equal(r.corpus.length, Object.keys(DESSIN_DU_CORPUS).length);
    assert.equal(r.introuvables, Object.keys(DESSIN_DU_CORPUS).length);
    assert.ok(r.corpus.every((f) => f.question === null && f.dessin === DESSIN_DU_CORPUS[f.id!]));
  });

  it("prend le texte de la base pour une question que la table nomme", () => {
    const [id, dessin] = Object.entries(DESSIN_DU_CORPUS)[0];
    const r = revueDesDessins([question({ id, question: "Retouchée ?", explanation: "L'info.", mnemonic: "L'astuce." })]);
    const fiche = r.corpus.find((f) => f.id === id)!;
    assert.deepEqual(
      [fiche.question, fiche.dessin, fiche.info, fiche.astuce, fiche.choix.length],
      ["Retouchée ?", dessin, "L'info.", "L'astuce.", 4],
    );
    assert.equal(r.introuvables, Object.keys(DESSIN_DU_CORPUS).length - 1);
  });

  it("ne montre qu'une fois une question du catalogue entrée dans la base, avec son texte de la base", () => {
    const ecrite = QUESTIONS_DESSINEES[0];
    // Une apostrophe ou une espace qui change en passant d'une base à l'autre ne la sépare pas de son dessin.
    const importee = question({ id: "importee", question: `${ecrite.question.replace("?", " ?")}`, mnemonic: "Celle de la base." });
    const r = revueDesDessins([importee]);
    const fiche = r.corpus.find((f) => f.id === "importee");
    assert.ok(fiche, "la question importée paraît avec le corpus");
    assert.equal(fiche.dessin, ecrite.dessin);
    assert.equal(fiche.astuce, "Celle de la base.");
    assert.equal(r.catalogue.length, QUESTIONS_DESSINEES.length - 1);
    assert.ok(!r.catalogue.some((f) => f.question === ecrite.question), "elle ne paraît pas une seconde fois avec le catalogue");
  });

  it("garde les questions du catalogue qui ne sont pas encore dans la base, avec leur astuce et ce qu'il reste à vérifier", () => {
    const r = revueDesDessins([]);
    assert.equal(r.catalogue.length, QUESTIONS_DESSINEES.length);
    assert.ok(r.catalogue.every((f) => f.question && f.bonne && f.choix.includes(f.bonne)));
    assert.ok(r.catalogue.some((f) => f.astuce?.includes("[")), "l'astuce garde son crochet");
    assert.ok(r.catalogue.every((f) => f.aVerifier !== "rien"));
  });

  it("montre les questions de démo dessinées", () => {
    const r = revueDesDessins([]);
    assert.deepEqual(
      r.demo.map((f) => f.id),
      Object.keys(DESSIN_DE_LA_QUESTION).sort((a, b) => Number(a.slice(5)) - Number(b.slice(5))),
    );
    assert.ok(r.demo.every((f) => f.question && f.bonne));
  });

  it("ne nomme que des dessins qui existent, sous des clés toutes différentes", () => {
    const r = revueDesDessins([question({ id: "importee", question: QUESTIONS_DESSINEES[3].question })]);
    const fiches = toutes(r);
    for (const f of fiches) assert.ok(Object.hasOwn(TOUS_LES_DESSINS, f.dessin), f.dessin);
    assert.equal(new Set(fiches.map((f) => f.cle)).size, fiches.length);
  });

  it("laisse de côté une question de la base qui n'a pas de dessin", () => {
    const r = revueDesDessins([question({ id: "sans-dessin", question: "Une question sans dessin ?" })]);
    assert.ok(!toutes(r).some((f) => f.id === "sans-dessin"));
  });
});
