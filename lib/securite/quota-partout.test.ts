import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { globSync } from "node:fs";
import { describe, it } from "node:test";
import ts from "typescript";

/**
 * Toute action serveur qui ouvre une séance ou une partie passe par le quota.
 *
 * « Rejouer ces questions », dans l'Historique, ouvrait une séance sans
 * l'appeler : la porte de côté du quota de créations (audit du 1er décembre
 * 2026). Une action est une adresse qu'on appelle à la main ; celle qu'on
 * oublie suffit.
 */
const CREE = /\bcreer(Seance|SeanceSurQuestions|Partie|PartieMatch|Royale)\w*\s*\(/;

function actionsDe(fichier: string): { nom: string; corps: string }[] {
  const source = ts.createSourceFile(fichier, readFileSync(fichier, "utf8"), ts.ScriptTarget.Latest, true);
  const actions: { nom: string; corps: string }[] = [];
  source.forEachChild((n) => {
    if (ts.isFunctionDeclaration(n) && n.name && n.body && n.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
      actions.push({ nom: n.name.text, corps: n.body.getText(source) });
    }
  });
  return actions;
}

describe("le quota de créations", () => {
  // Le debug est réservé aux administrateurs, que le quota ne limite jamais
  // (voir refusDeCreation) — et chacune de ses actions vérifie le rôle.
  const fichiers = globSync("app/**/actions.ts").filter((f) => !f.startsWith("app/debug/"));

  it("trouve les actions qui créent", () => {
    const creatrices = fichiers.flatMap((f) => actionsDe(f).filter((a) => CREE.test(a.corps)).map((a) => a.nom));
    assert.ok(creatrices.includes("creerSeanceAction"), creatrices.join(", "));
    assert.ok(creatrices.includes("rejouerQuestionsAction"), creatrices.join(", "));
  });

  it("est appelé par chacune d'elles", () => {
    const oublis = fichiers.flatMap((f) =>
      actionsDe(f)
        .filter((a) => CREE.test(a.corps) && !/\brefusDeCreation\s*\(/.test(a.corps))
        .map((a) => `${f} › ${a.nom}`),
    );
    assert.deepEqual(oublis, []);
  });
});
