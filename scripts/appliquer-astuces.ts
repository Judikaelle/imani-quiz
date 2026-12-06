/**
 * Écrire un lot d'astuces relu dans la base de questions — le geste de Pierre.
 *
 *   npm run astuces:appliquer -- 2            # à blanc : dit ce qui partirait, n'écrit rien
 *   npm run astuces:appliquer -- 2 --ecrire   # écrit, après `npm run sauvegarde`
 *
 * `--par tony` signe le journal d'un autre nom que « pierre ».
 *
 * Ce qui part, et ce qui attend : lib/corpus/application.ts. En bref, une
 * entrée signalée (`pourPierre`, `aVerifier`) ne part que tranchée dans
 * Debug › Astuces ; une entrée écartée ne part jamais ; une question retouchée
 * depuis l'export du lot est laissée, et dite. Chaque écriture se consigne au
 * journal des retouches, avant et après, avec le numéro du lot.
 *
 * Sur une base distante, `--ecrire` exige une sauvegarde de la base de
 * questions de moins de deux heures (data/sauvegardes).
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Cible, cibleAnglaiseDe, cibleDe, type EtatDAstuce, planDe } from "@/lib/corpus/application";
import { lotDAstuces } from "@/lib/corpus/astuces";
import type { QuestionDuCorpus } from "@/lib/corpus/csv";
import { appliquer, lireEtats, lireEtatsAnglais, lireSorts } from "@/lib/corpus/sort-des-astuces";
import { type QuestionTraduite, reporterDansLeLot } from "@/lib/corpus/traductions";
import { estLocale, exigerUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";

const args = process.argv.slice(2);
const numero = Number(args.find((a) => /^\d+$/.test(a)));
const ecrire = args.includes("--ecrire");
const par = args.includes("--par") ? args[args.indexOf("--par") + 1] : "pierre";
const DEUX_HEURES = 2 * 60 * 60 * 1000;

function sortir(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const lot = lotDAstuces(numero);
  if (!lot) sortir(`Lot inconnu : « ${args.join(" ")} ». Les lots sont dans lib/corpus/astuces/index.ts.`);

  const url = exigerUneBaseDeQuestionsDeTricky(process.env.TURSO_DATABASE_URL, "Appliquer un lot d'astuces");
  console.log(`${estLocale(url) ? "Base de questions LOCALE :" : "Base de questions DISTANTE :"} ${url.split("?")[0]}`);
  if (ecrire && !estLocale(url)) {
    const dossier = join("data", "sauvegardes");
    const recentes = readdirSync(dossier, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.startsWith("questions-"))
      .filter((f) => Date.now() - statSync(join(dossier, f.name)).mtimeMs < DEUX_HEURES);
    if (!recentes.length) sortir("Aucune sauvegarde de la base de questions de moins de deux heures : npm run sauvegarde, puis relancer.");
  }

  // L'export dont les lots sont tirés : ce que la question était quand le lot
  // a été écrit. Le même que scripts/lot-d-astuces.ts.
  const exports = readdirSync(join("data", "corpus")).filter((f) => /^questions-.*\.json$/.test(f)).sort();
  if (!exports.length) sortir("Aucun export importé dans data/corpus : npm run corpus:importer -- <export.csv>");
  const { questions } = JSON.parse(readFileSync(join("data", "corpus", exports.at(-1)!), "utf8")) as { questions: QuestionDuCorpus[] };
  const exportees = new Map(questions.map((q) => [q.id, q]));

  const sorts = await lireSorts(numero);
  const etats = await lireEtats(lot.entrees.map((e) => e.id));
  const etatsEn = await lireEtatsAnglais(lot.entrees.map((e) => e.id));
  // Ce que l'anglais devient, pour le reporter dans les lots de traduction :
  // `npm run traductions:importer` les relit, et sans ça défairait l'écriture.
  const anglaisEcrit = new Map<string, Partial<EtatDAstuce>>();

  const compte = { ecrites: 0, inchangees: 0, deja: 0, ecartees: 0, aTrancher: 0, conflits: 0, sansAnglais: 0 };
  const laissees: string[] = [];
  const nom = (id: string) => `${id.slice(0, 8)} ${(etats.get(id)?.question ?? "").slice(0, 60)}`;

  for (const e of lot.entrees) {
    const cible = cibleDe(e, sorts.get(e.id));
    if ("retenue" in cible) {
      if (cible.retenue === "deja") compte.deja++;
      else if (cible.retenue === "ecartee") compte.ecartees++;
      else {
        compte.aTrancher++;
        laissees.push(`à trancher   ${nom(e.id)}`);
      }
      continue;
    }
    const actuel = etats.get(e.id);
    const exportee = exportees.get(e.id);
    if (!actuel || !exportee) {
      compte.conflits++;
      laissees.push(`introuvable  ${e.id.slice(0, 8)} ${actuel ? "dans l'export" : "dans la base"}`);
      continue;
    }
    const plan = planDe(cible as Cible, actuel, { mnemonic: exportee.mnemonic, explanation: exportee.explanation });
    if ("conflit" in plan) {
      compte.conflits++;
      laissees.push(`conflit      ${nom(e.id)} — ${plan.conflit}`);
      continue;
    }
    // L'anglais part avec le français qu'il traduit, ou pas du tout : une
    // correction retouchée à la main n'a pas encore le sien, et le script le dit.
    const cibleEn = cibleAnglaiseDe(e, cible as Cible);
    const actuelEn = etatsEn.get(e.id);
    const planEn = cibleEn && actuelEn ? planDe(cibleEn, actuelEn, actuelEn) : null;
    if (planEn && "conflit" in planEn) {
      compte.conflits++;
      laissees.push(`conflit      ${nom(e.id)} — en anglais, ${planEn.conflit}`);
      continue;
    }
    const ecrireEn = planEn?.ecrire ?? {};
    if (!planEn && Object.keys(plan.ecrire).length && actuelEn) {
      compte.sansAnglais++;
      laissees.push(`sans anglais ${nom(e.id)} — le français change, l'anglais reste à écrire`);
    }
    if (Object.keys(plan.ecrire).length || Object.keys(ecrireEn).length) compte.ecrites++;
    else compte.inchangees++;
    if (Object.keys(ecrireEn).length) anglaisEcrit.set(e.id, ecrireEn);
    if (ecrire) await appliquer(par, numero, e.id, actuel, plan.ecrire, actuelEn && { avant: actuelEn, ecrire: ecrireEn });
  }

  console.log(`\nLot ${numero} (${lot.auteur}), ${lot.entrees.length} entrées${ecrire ? "" : " — À BLANC, rien n'est écrit"} :`);
  console.log(`  ${compte.ecrites} ${ecrire ? "écrites" : "à écrire"}, ${compte.inchangees} déjà conformes`);
  console.log(`  ${compte.deja} appliquées avant, ${compte.ecartees} écartées`);
  console.log(`  ${compte.aTrancher} à trancher dans Debug › Astuces, ${compte.conflits} en conflit`);
  console.log(`  ${anglaisEcrit.size} avec leur anglais, ${compte.sansAnglais} dont l'anglais reste à écrire`);
  if (ecrire && anglaisEcrit.size) {
    const fichiers = reporterLAnglais(anglaisEcrit);
    console.log(`\nTraductions reportées dans ${fichiers.join(", ")} : à committer.`);
  }
  if (laissees.length) console.log(`\nLaissées :\n  ${laissees.join("\n  ")}`);
  if (!ecrire && compte.ecrites) console.log(`\nPour écrire : npm run sauvegarde, puis npm run astuces:appliquer -- ${numero} --ecrire`);
}

/** Reporte l'anglais écrit dans les lots de traduction, qui font foi pour `traductions:importer`. */
function reporterLAnglais(anglais: Map<string, Partial<EtatDAstuce>>): string[] {
  const dossier = join("lib", "corpus", "traductions", "en");
  const touches: string[] = [];
  for (const f of readdirSync(dossier).filter((n) => /^lot-\d+\.json$/.test(n))) {
    const chemin = join(dossier, f);
    const lot = JSON.parse(readFileSync(chemin, "utf8")) as QuestionTraduite[];
    if (reporterDansLeLot(lot, anglais)) {
      writeFileSync(chemin, `${JSON.stringify(lot, null, 2)}\n`);
      touches.push(chemin);
    }
  }
  return touches;
}

main().catch((e) => sortir(e instanceof Error ? e.message : String(e)));
