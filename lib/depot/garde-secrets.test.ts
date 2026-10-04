import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Les identifiants de production se donnent à UNE commande, jamais au shell.
 *
 * Le README et l'aide de la sauvegarde et de la purge prescrivaient
 * `set -a; . ./.env.secrets.local; set +a` : les identifiants restaient
 * exportés pour toute la session. Or une variable du shell l'emporte sur un
 * fichier — `node --env-file` ne l'écrase pas, Next non plus. La commande
 * « locale » qu'on tapait ensuite, une migration ou `npm run dev`, visait donc
 * la production. C'est la famille de l'incident du 22 septembre, prise par
 * l'autre bout.
 *
 * Le fichier se nomme donc dans la commande elle-même : `--env-file` sur la
 * ligne pour les migrations, dans package.json pour la sauvegarde et la purge,
 * qui ne servent qu'à la base hébergée. Ce test relit ce qu'on donne à copier
 * — le README, AGENTS.md, les scripts et leur aide — pour que l'export ne
 * revienne pas. Les plans datés de docs/ restent ce qu'ils étaient.
 */
const RACINE = join(import.meta.dirname, "..", "..");

/** Charger le fichier dans le shell courant : `. ./.env.secrets.local`, ou `source`. */
const DANS_LE_SHELL = /(?:^|[\s;(&|])(?:\.|source)\s+(?:\.\/)?\.env\.secrets/;

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.tsx?$/.test(nom) && !nom.includes(".test.") ? [chemin] : [];
  });
}

describe("les secrets de production", () => {
  it("ne s'exportent dans le shell nulle part où l'on donne une commande à copier", () => {
    const fichiers = [
      join(RACINE, "README.md"),
      join(RACINE, "AGENTS.md"),
      ...sources(join(RACINE, "scripts")),
      ...sources(join(RACINE, "lib")),
    ];
    const fautifs: string[] = [];
    for (const f of fichiers) {
      for (const [i, ligne] of readFileSync(f, "utf8").split("\n").entries()) {
        if (DANS_LE_SHELL.test(ligne)) fautifs.push(`${f.replace(RACINE + "/", "")}:${i + 1} ${ligne.trim()}`);
      }
    }
    assert.deepEqual(fautifs, []);
  });

  it("la sauvegarde et la purge lisent elles-mêmes le fichier de production", () => {
    // `npm run` ajoute ses arguments APRÈS le script : `--env-file` n'y peut
    // rien. Sans le fichier nommé dans la commande npm, `npm run sauvegarde`
    // ne trouve aucune base, et l'on retourne l'exporter dans le shell pour la
    // faire marcher. Les deux ne servent qu'à la base hébergée.
    const { scripts } = JSON.parse(readFileSync(join(RACINE, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    for (const nom of ["sauvegarde", "purger"]) {
      assert.match(scripts[nom], /--env-file=\.env\.secrets\.local\s/, `npm run ${nom} ne charge plus son fichier`);
    }
  });

  it("reconnaît la forme qui a été retirée, et laisse passer celle des migrations", () => {
    // Sans ce contre-exemple, le test du dessus passerait aussi avec un motif
    // qui ne trouve rien.
    assert.ok(DANS_LE_SHELL.test("set -a; . ./.env.secrets.local; set +a"));
    assert.ok(DANS_LE_SHELL.test("source .env.secrets.local"));
    assert.ok(!DANS_LE_SHELL.test("npx tsx --env-file=.env.secrets.local lib/db/migrate-duel.ts"));
  });
});
