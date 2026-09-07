import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { accessSync, constants, readFileSync } from "node:fs";

/**
 * Le hook qui vérifie avant de pousser est-il seulement branché ?
 *
 * `core.hooksPath` est une configuration **locale à chaque clone** : elle ne
 * voyage pas avec git. Le script `prepare` la pose à l'installation, donc qui
 * tire des modifications sans relancer `npm install` pousse sans aucune
 * vérification — et ne le sait pas, puisqu'un hook absent ne dit rien.
 *
 * D'où ce test, qui échoue là où le silence régnait. Il passe en intégration
 * continue (`npm ci` déclenche `prepare` comme le reste) et chez qui a
 * installé ; il ne se plaint qu'auprès de la personne concernée.
 */
function dansUnDepotGit(): boolean {
  try {
    execFileSync("git", ["rev-parse", "--git-dir"], { stdio: "pipe" });
    return true;
  } catch {
    return false; // archive téléchargée, image de construction : rien à garder
  }
}

describe("le garde-fou d'avant poussée", () => {
  it("est branché sur ce clone", { skip: !dansUnDepotGit() }, () => {
    let chemin = "";
    try {
      chemin = execFileSync("git", ["config", "core.hooksPath"], { encoding: "utf8" }).trim();
    } catch {
      // git rend 1 quand la clé n'existe pas : c'est le cas qu'on cherche.
    }
    assert.equal(
      chemin,
      ".githooks",
      "Le hook pre-push n'est pas branché sur ce clone : lance `npm install` " +
        "(c'est son script `prepare` qui pose la configuration). Sans lui, " +
        "`git push` ne vérifie rien.",
    );
  });

  it("pointe sur un fichier exécutable, sinon git l'ignore en silence", () => {
    accessSync(".githooks/pre-push", constants.X_OK);
  });

  it("est posé par le script prepare, et pas seulement par une consigne", () => {
    const paquet = JSON.parse(readFileSync("package.json", "utf8")) as { scripts: Record<string, string> };
    assert.match(paquet.scripts.prepare ?? "", /core\.hooksPath \.githooks/);
  });
});
