import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Deux poussées rapprochées ne doivent pas déployer dans le désordre.
 *
 * L'intégration continue déploie la tête de branche une fois verte. Sans garde
 * de concurrence, deux poussées à quelques minutes d'écart lancent deux
 * exécutions en parallèle, donc deux déploiements — et rien ne dit lequel
 * aliasera en dernier. Le 2026-09-13, c'est le commit le PLUS ANCIEN qui a
 * gagné la course, de trente secondes : la production est revenue en arrière
 * toute seule, un correctif en moins.
 *
 * Le défaut est invisible par construction — les deux exécutions étaient
 * vertes, c'est leur ORDRE qui ne l'était pas — donc rien ne le rattraperait
 * la prochaine fois. D'où ce test, sur un fichier que la suite ne lit pas
 * autrement.
 */
const CI = readFileSync(join(import.meta.dirname, "..", "..", ".github", "workflows", "ci.yml"), "utf8");

describe("l'intégration continue ne déploie pas dans le désordre", () => {
  it("n'admet qu'une exécution par branche", () => {
    assert.match(CI, /^concurrency:/m, "sans groupe de concurrence, deux poussées déploient en parallèle");
    assert.match(CI, /group:\s*\$\{\{\s*github\.workflow\s*\}\}-\$\{\{\s*github\.ref\s*\}\}/);
  });

  it("laisse gagner la plus récente", () => {
    // `false` ferait la file d'attente : les deux se déploieraient, dans
    // l'ordre — correct aussi, mais on paierait la vérification d'un commit
    // qu'on n'a plus l'intention de servir.
    assert.match(CI, /cancel-in-progress:\s*true/, "la poussée suivante doit annuler celle qui court");
  });

  it("déploie toujours après le vert, et sur main seulement", () => {
    // La garde de concurrence ne doit pas avoir déplacé ce qui la précédait.
    assert.match(CI, /needs:\s*\[verifier, parcours\]/);
    assert.match(CI, /github\.ref == 'refs\/heads\/main'/);
  });
});
