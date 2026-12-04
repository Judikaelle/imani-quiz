/**
 * Verser les traductions du corpus dans la base de questions.
 *
 *   npm run traductions:importer -- en            # à blanc : dit ce qui partirait
 *   npm run traductions:importer -- en --ecrire   # écrit, après `npm run sauvegarde`
 *
 * Lit tous les lots de lib/corpus/traductions/<langue>/, les vérifie
 * (lib/corpus/traductions.ts) — un seul lot fautif et rien n'est écrit — puis
 * écrit une ligne par question dans `question_traduction`, en remplaçant celle
 * qui y était : relancer après une retouche de lot la reporte.
 *
 * Sur une base distante, `--ecrire` exige une sauvegarde de la base de
 * questions de moins de deux heures (data/sauvegardes), comme les astuces.
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { defautsDuLotTraduit, ecrireLesTraductions, lignesDuLot, type LigneTraduite, type QuestionTraduite } from "@/lib/corpus/traductions";
import { estLocale, exigerUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";
import { getDb } from "@/lib/db/client";

const args = process.argv.slice(2);
const langue = args.find((a) => /^[a-z]{2}$/.test(a));
const ecrire = args.includes("--ecrire");
const DEUX_HEURES = 2 * 60 * 60 * 1000;

function sortir(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  if (!langue) sortir("Quelle langue ? npm run traductions:importer -- en");
  const dossier = join("lib", "corpus", "traductions", langue);
  const fichiers = readdirSync(dossier).filter((f) => /^lot-\d{3}\.json$/.test(f)).sort();
  if (!fichiers.length) sortir(`Aucun lot dans ${dossier}.`);

  const lignes: LigneTraduite[] = [];
  const defauts: string[] = [];
  for (const f of fichiers) {
    const lot = JSON.parse(readFileSync(join(dossier, f), "utf8")) as QuestionTraduite[];
    for (const d of defautsDuLotTraduit(lot)) defauts.push(`${f} ${d}`);
    lignes.push(...lignesDuLot(lot, langue, f.replace(/\.json$/, "")));
  }
  if (defauts.length) sortir(`Des lots ne sont pas prêts, rien n'est écrit :\n  ${defauts.join("\n  ")}`);
  const ids = new Set(lignes.map((l) => l.questionId));
  if (ids.size !== lignes.length) sortir("Une même question figure dans deux lots : rien n'est écrit.");

  const url = exigerUneBaseDeQuestionsDeTricky(process.env.TURSO_DATABASE_URL, "Importer des traductions");
  console.log(`${estLocale(url) ? "Base de questions LOCALE :" : "Base de questions DISTANTE :"} ${url.split("?")[0]}`);
  if (ecrire && !estLocale(url)) {
    const sauvegardes = join("data", "sauvegardes");
    const recentes = readdirSync(sauvegardes, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.startsWith("questions-"))
      .filter((f) => Date.now() - statSync(join(sauvegardes, f.name)).mtimeMs < DEUX_HEURES);
    if (!recentes.length) sortir("Aucune sauvegarde de la base de questions de moins de deux heures : npm run sauvegarde, puis relancer.");
  }

  const existantes = new Set((await getDb().all<{ id: string }>(sql`select id from quiz_question`)).map((r) => r.id));
  const deja = (
    await getDb().all<{ n: number }>(sql`select count(*) as n from question_traduction where langue = ${langue}`)
  )[0].n;
  const orphelines = lignes.filter((l) => !existantes.has(l.questionId));
  const aAdapter = lignes.filter((l) => l.statut === "a-adapter").length;

  console.log(`\n${fichiers.length} lots, ${lignes.length} questions en « ${langue} » — ${ecrire ? "ÉCRITURE" : "À BLANC, rien n'est écrit"} :`);
  console.log(`  ${lignes.length - aAdapter} traduites, ${aAdapter} à adapter`);
  console.log(`  ${deja} déjà dans la base pour cette langue (remplacées)`);
  console.log(`  ${orphelines.length} sans question française dans cette base (laissées)`);
  for (const o of orphelines.slice(0, 20)) console.log(`    ${o.lot} ${o.questionId}`);

  if (!ecrire) {
    console.log("\nPour écrire : npm run sauvegarde, puis la même commande avec --ecrire");
    return;
  }
  const r = await ecrireLesTraductions(getDb(), lignes);
  const relues = (
    await getDb().all<{ n: number }>(sql`select count(*) as n from question_traduction where langue = ${langue}`)
  )[0].n;
  if (relues < r.ecrites) sortir(`${r.ecrites} écrites, mais ${relues} seulement se relisent.`);
  console.log(`\n${r.ecrites} traductions écrites ; ${relues} se relisent en « ${langue} ».`);
}

main().catch((e) => sortir(e instanceof Error ? e.message : String(e)));
