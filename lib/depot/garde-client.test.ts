import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, it } from "node:test";
import ts from "typescript";

/**
 * Ce que le navigateur reçoit ne tire jamais la couche base de données.
 *
 * Deux écrans de l'Entraînement importaient une valeur d'un module de
 * requêtes — `shuffled` de lib/quiz/queries.ts, `SOLO_QUESTION_COUNTS` de
 * lib/solo/queries.ts — et leur paquet emportait drizzle-orm et tout le
 * schéma : 63 Ko de code jamais exécuté, avec le plan des tables. Le dépôt
 * connaissait le piège (lib/quiz/melange.ts a été sorti pour lui), et rien ne
 * le gardait.
 *
 * `import "server-only"` ne convient pas : lib/db/client.ts est aussi chargé
 * par tsx dans les scripts et par node:test. Ce test suit donc lui-même les
 * imports de valeurs depuis chaque fichier "use client". Il s'arrête aux
 * actions serveur ("use server") : le paquet les remplace par des références,
 * et leur code reste sur le serveur.
 *
 * Plus strict que le paquet, et c'est voulu : un import de valeur que le
 * bundler aurait élagué compte quand même. La frontière se lit dans le
 * source, pas dans ce qu'un outil a bien voulu retirer.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const INTERDITS = [/^drizzle-orm(\/|$)/, /^@libsql\//];
const EXTENSIONS = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"];

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx?$/.test(nom) && !nom.includes(".test.") ? [chemin] : [];
  });
}

function directive(source: string): string | null {
  return /^\s*["'](use client|use server)["']/.exec(source)?.[1] ?? null;
}

/**
 * Les modules qu'un fichier importe pour leurs valeurs.
 *
 * `import type`, `export type` et les imports dont chaque nom est marqué
 * `type` disparaissent à la compilation : ils ne comptent pas. Un import pour
 * effet de bord (`import "x"`) et un `import("x")` comptent.
 */
export function importsDeValeurs(source: string, nom = "source.tsx"): string[] {
  const fichier = ts.createSourceFile(nom, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const vus: string[] = [];
  const visiter = (noeud: ts.Node) => {
    if (ts.isImportDeclaration(noeud) && ts.isStringLiteral(noeud.moduleSpecifier)) {
      const clause = noeud.importClause;
      const toutEnType =
        clause !== undefined &&
        (clause.isTypeOnly ||
          (clause.name === undefined &&
            clause.namedBindings !== undefined &&
            ts.isNamedImports(clause.namedBindings) &&
            clause.namedBindings.elements.length > 0 &&
            clause.namedBindings.elements.every((e) => e.isTypeOnly)));
      if (!toutEnType) vus.push(noeud.moduleSpecifier.text);
    } else if (ts.isExportDeclaration(noeud) && noeud.moduleSpecifier && ts.isStringLiteral(noeud.moduleSpecifier)) {
      if (!noeud.isTypeOnly) vus.push(noeud.moduleSpecifier.text);
    } else if (
      ts.isCallExpression(noeud) &&
      noeud.expression.kind === ts.SyntaxKind.ImportKeyword &&
      noeud.arguments[0] &&
      ts.isStringLiteral(noeud.arguments[0])
    ) {
      vus.push(noeud.arguments[0].text);
    }
    ts.forEachChild(noeud, visiter);
  };
  visiter(fichier);
  return vus;
}

/** Le fichier du dépôt qu'un chemin d'import désigne, ou null pour un paquet ou une feuille de style. */
function resoudre(depuis: string, specifieur: string): string | null {
  const base = specifieur.startsWith("@/")
    ? join(RACINE, specifieur.slice(2))
    : specifieur.startsWith(".")
      ? join(dirname(depuis), specifieur)
      : null;
  if (!base) return null;
  for (const ext of EXTENSIONS) {
    const chemin = base + ext;
    if (existsSync(chemin) && statSync(chemin).isFile() && /\.tsx?$/.test(chemin)) return chemin;
  }
  return null;
}

/** Les chaînes d'imports qui mènent d'un fichier client à la couche base de données. */
function fuites(entree: string): string[] {
  const trouvees: string[] = [];
  const vus = new Set<string>();
  const suivre = (fichier: string, chaine: string[]) => {
    if (vus.has(fichier)) return;
    vus.add(fichier);
    const source = readFileSync(fichier, "utf8");
    if (fichier !== entree && directive(source) === "use server") return;
    for (const specifieur of importsDeValeurs(source, fichier)) {
      const ici = [...chaine, relative(RACINE, fichier)];
      if (INTERDITS.some((m) => m.test(specifieur))) {
        trouvees.push([...ici, specifieur].join(" → "));
        continue;
      }
      const cible = resoudre(fichier, specifieur);
      if (cible) suivre(cible, ici);
    }
  };
  suivre(entree, []);
  return trouvees;
}

describe("le paquet du navigateur", () => {
  it("n'emporte ni drizzle-orm ni le client de la base", () => {
    const clients = ["app", "components", "lib"]
      .flatMap((d) => sources(join(RACINE, d)))
      .filter((f) => directive(readFileSync(f, "utf8")) === "use client");
    assert.ok(clients.length > 20, `trop peu de fichiers client trouvés (${clients.length}) : le test ne regarde plus rien`);
    const toutes = [...new Set(clients.flatMap(fuites))];
    assert.deepEqual(toutes, [], `la couche base de données part dans le navigateur :\n${toutes.join("\n")}`);
  });

  it("distingue un import de valeur d'un import de type", () => {
    assert.deepEqual(importsDeValeurs('import type { A } from "a";'), []);
    assert.deepEqual(importsDeValeurs('import { type A, type B } from "a";'), []);
    assert.deepEqual(importsDeValeurs('import { type A, b } from "a";'), ["a"]);
    assert.deepEqual(importsDeValeurs('import A from "a";'), ["a"]);
    assert.deepEqual(importsDeValeurs('import "a";'), ["a"]);
    assert.deepEqual(importsDeValeurs('export { a } from "a";'), ["a"]);
    assert.deepEqual(importsDeValeurs('export type { A } from "a";'), []);
    assert.deepEqual(importsDeValeurs('const m = await import("a");'), ["a"]);
  });
});
