import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { getDb } from "@/lib/db/client";
import { questionTraduction, quizQuestion } from "@/lib/db/schema";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { aiguiller } from "@/lib/seo/public";
import { idDuSlug, QUESTIONS_DESSINEES, slugDe } from "@/lib/seo/questions";
import { questionPublique, questionsPubliques } from "@/lib/seo/questions-publiques";

describe("l'adresse d'une question publique", () => {
  it("se lit : l'énoncé sans accents ni ponctuation, puis le début de l'identifiant", () => {
    assert.equal(slugDe("Quelle est la capitale du Canada ?", "d47b2752-4010-48af-9dd7-41fc943c4da1"), "quelle-est-la-capitale-du-canada-d47b2752");
    assert.equal(slugDe("Qu'est-ce qu'un œuf « à la coque » ?", "abcdef12-0000"), "qu-est-ce-qu-un-oeuf-a-la-coque-abcdef12");
  });

  it("coupe un énoncé long à un mot entier", () => {
    const slug = slugDe("Quel sport collectif se joue avec un ballon ovale, deux équipes de quinze joueurs, et des poteaux en forme de H ?", "79ce31e1-21ca");
    assert.ok(slug.length <= 80 + 9, slug);
    assert.match(slug, /-79ce31e1$/);
    assert.doesNotMatch(slug, /-[a-z]{1,2}-79ce31e1$/, "pas un mot tronqué au bout");
  });

  it("retrouve chaque question dessinée par la fin de son adresse, et aucune autre", () => {
    for (const id of QUESTIONS_DESSINEES) assert.equal(idDuSlug(slugDe("Énoncé quelconque", id)), id);
    assert.equal(new Set(QUESTIONS_DESSINEES.map((id) => id.slice(0, 8))).size, QUESTIONS_DESSINEES.length, "huit caractères suffisent à les distinguer");
    assert.equal(idDuSlug("quelle-est-la-capitale-00000000"), null);
    assert.equal(idDuSlug("sans-identifiant"), null);
  });

  it("est publique, en français comme en anglais — mais pas plus bas", () => {
    assert.deepEqual(aiguiller("/questions", false), { type: "suite", langue: "fr" });
    assert.deepEqual(aiguiller("/questions/la-capitale-d47b2752", false), { type: "suite", langue: "fr" });
    assert.deepEqual(aiguiller("/en/questions/the-capital-d47b2752", false), { type: "reecrire", vers: "/questions/the-capital-d47b2752", langue: "en" });
    assert.equal(aiguiller("/questions/a/b", false).type, "connexion");
  });
});

describe("les questions publiques", () => {
  let cleanup: () => void;
  const [verifiee, nonVerifiee, aAdapter, sansTraduction] = QUESTIONS_DESSINEES;
  const EXPLICATION = "Parce que.\n\nSource : https://fr.wikipedia.org/wiki/A ; https://www.britannica.com/a";

  before(async () => {
    ({ cleanup } = await useTestDb());
    const db = getDb(); // la base de questions, pas celle des parties
    await seedThemes([{ slug: "cg-public", name: "Public", questions: 0 }]);
    const question = (id: string, factCheck: "verified" | "unverified") => ({
      id, documentId: "doc-cg-public", mode: "qcm" as const, question: `Question ${id.slice(0, 4)} ?`,
      choices: ["Bonne", "B", "C", "D"], answer: "Bonne", explanation: EXPLICATION, factCheck,
    });
    await db.insert(quizQuestion).values([question(verifiee, "verified"), question(nonVerifiee, "unverified"), question(aAdapter, "verified"), question(sansTraduction, "verified")]).run();
    const traduction = (id: string, statut: "traduite" | "a-adapter") => ({
      questionId: id, langue: "en", statut, question: `English ${id.slice(0, 4)}?`, choices: ["Right", "B", "C", "D"], answer: "Right", explanation: EXPLICATION, lot: "test",
    });
    await db.insert(questionTraduction).values([traduction(verifiee, "traduite"), traduction(aAdapter, "a-adapter")]).run();
  });

  after(() => cleanup());

  it("ne publient que les questions vérifiées", async () => {
    const ids = (await questionsPubliques("fr")).map((q) => q.id).sort();
    assert.deepEqual(ids, [verifiee, aAdapter, sansTraduction].sort());
    assert.equal(await questionPublique(nonVerifiee, "fr"), null);
  });

  it("ne publient en anglais que les questions traduites, sous leur énoncé anglais", async () => {
    const en = await questionsPubliques("en");
    assert.deepEqual(en.map((q) => q.id), [verifiee]);
    assert.equal(en[0].answer, "Right");
    assert.equal(en[0].chemin, `/questions/${slugDe(`English ${verifiee.slice(0, 4)}?`, verifiee)}`);
  });
});
