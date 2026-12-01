import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withoutSolution } from "./etat";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * L'ordre des propositions qui part vers le navigateur.
 *
 * Le corpus range la bonne réponse EN TÊTE (lib/corpus/nouvelles.ts l'exige),
 * et `withoutSolution` gardait cet ordre : seul le navigateur mélangeait. Il
 * suffisait d'ouvrir l'onglet Réseau pour lire `choices[0]` — la réponse —,
 * en Solo, en Multijoueur et en Battle Royale (audit du 1er décembre 2026).
 */

process.env.AUTH_SECRET = "secret-des-tests-de-l-ordre-servi";

const question = (id: string): SessionQuestion => ({
  id,
  mode: "qcm",
  question: `Question ${id} ?`,
  choices: ["La bonne", "Fausse A", "Fausse B", "Fausse C"],
  answer: "La bonne",
  acceptedAnswers: null,
  explanation: null,
  image: null,
  mnemonic: null,
  choiceNotes: null,
  documentId: "doc",
  documentTitle: "Doc",
  documentSlug: "doc",
});

describe("l'ordre des propositions servi au navigateur", () => {
  it("ne laisse pas la bonne réponse à sa place du corpus", () => {
    const positions = [0, 0, 0, 0];
    for (let k = 0; k < 400; k++) {
      const servie = withoutSolution(question(`q-${k}`), "partie-1");
      positions[servie.choices!.indexOf("La bonne")]++;
    }
    // 400 tirages, quatre places : chacune autour de 100. Toujours 0 avant le correctif.
    for (const [place, n] of positions.entries()) assert.ok(n > 60 && n < 140, `place ${place} : ${n} fois sur 400 (${positions})`);
  });

  it("garde les mêmes propositions, sans en perdre ni en ajouter", () => {
    const servie = withoutSolution(question("q-1"), "partie-1");
    assert.deepEqual([...servie.choices!].sort(), [...question("q-1").choices!].sort());
  });

  it("sert le même ordre à chaque sondage de la même partie", () => {
    const a = withoutSolution(question("q-7"), "partie-1").choices;
    for (let k = 0; k < 5; k++) assert.deepEqual(withoutSolution(question("q-7"), "partie-1").choices, a);
  });

  it("change d'ordre d'une partie à l'autre", () => {
    const ordres = new Set(Array.from({ length: 30 }, (_, k) => withoutSolution(question("q-7"), `partie-${k}`).choices!.join("|")));
    assert.ok(ordres.size > 5, `${ordres.size} ordres différents sur 30 parties`);
  });

  it("dépend du secret du serveur : l'identifiant de partie et de question ne suffisent pas à le refaire", () => {
    const avec = (secret: string) => {
      process.env.AUTH_SECRET = secret;
      return Array.from({ length: 20 }, (_, k) => withoutSolution(question(`q-${k}`), "partie-1").choices!.join("|")).join("/");
    };
    const a = avec("premier-secret");
    const b = avec("second-secret");
    process.env.AUTH_SECRET = "secret-des-tests-de-l-ordre-servi";
    assert.notEqual(a, b);
  });

  it("laisse une question sans propositions telle quelle", () => {
    assert.equal(withoutSolution({ ...question("libre"), mode: "libre", choices: null }, "partie-1").choices, null);
  });
});
