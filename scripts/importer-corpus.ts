/**
 * Range dans le projet un export CSV du corpus (`npm run questions:export`,
 * côté Pierre), pour le trier sur pièces — voir lib/corpus/csv.ts.
 *
 * Deux fichiers dans data/corpus/, que git ignore (`/data`) — c'est le
 * contenu de Hyphe, il ne part pas dans le dépôt :
 * - `brut/<nom>.csv`, l'export tel qu'il est arrivé, jamais retouché ;
 * - `questions-<date>.json`, les mêmes questions lues, listes et notes par
 *   choix remises en structure.
 *
 * Une ligne illisible est écartée et dite ; l'import continue.
 *
 * Usage :
 *   npm run corpus:importer -- ~/Téléchargements/questions-2026-11-10.csv
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { questionsDuCsv } from "@/lib/corpus/csv";

const source = process.argv[2];
if (!source) {
  console.error("Donner le chemin de l'export : npm run corpus:importer -- <fichier.csv>");
  process.exit(1);
}

const dossier = join("data", "corpus");
mkdirSync(join(dossier, "brut"), { recursive: true });
const { questions, erreurs } = questionsDuCsv(readFileSync(source, "utf8"));

const date = basename(source).match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? new Date().toISOString().slice(0, 10);
const brut = join(dossier, "brut", basename(source));
const json = join(dossier, `questions-${date}.json`);
copyFileSync(source, brut);
writeFileSync(json, JSON.stringify({ source: basename(source), importeLe: new Date().toISOString(), total: questions.length, questions }, null, 1));

const compte = (cle: (q: (typeof questions)[number]) => string) =>
  Object.entries(Object.groupBy(questions, cle))
    .map(([k, l]) => `${l?.length} ${k}`)
    .join(", ");
console.log(`${questions.length} questions lues (${compte((q) => q.mode)})`);
console.log(`niveaux : ${compte((q) => q.niveau ?? "sans niveau")}`);
console.log(`vérification : ${compte((q) => q.factCheck)}`);
console.log(`culture générale : ${questions.filter((q) => q.types.some((t) => t.startsWith("cg-"))).length}`);
if (erreurs.length) {
  console.log(`\n${erreurs.length} ligne(s) écartée(s) :`);
  for (const e of erreurs) console.log(`  ${e}`);
}
console.log(`\n→ ${brut}\n→ ${json}`);
