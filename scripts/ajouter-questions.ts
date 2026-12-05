/**
 * Ajouter un lot de nouvelles questions à la base de questions.
 *
 *   npm run questions:ajouter -- lib/corpus/nouvelles/<lot>.json            # à blanc
 *   npm run questions:ajouter -- lib/corpus/nouvelles/<lot>.json --ecrire   # écrit, après `npm run sauvegarde`
 *
 * Les questions naissent dans Tricky Quiz depuis le 28 novembre 2026. Ce
 * qu'il leur faut : lib/corpus/nouvelles.ts — un lot qui ne le remplit pas
 * n'écrit rien du tout. Chaque question rejoint la fiche de son thème (celle
 * qui porte le plus de questions de ce thème : « Histoire », « Littérature »…),
 * entre « vérifiée » avec sa note, et n'écrase jamais rien : une question
 * dont l'identifiant ou l'énoncé est déjà dans la base est laissée, et dite.
 *
 * Chaque question porte sa traduction dans les autres langues du jeu, et
 * l'écrit dans `question_traduction` avec elle : sans traduction, une
 * question ne sortirait jamais dans une partie en anglais.
 *
 * Sur une base distante, `--ecrire` exige une sauvegarde de la base de
 * questions de moins de deux heures (data/sauvegardes), comme les astuces.
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { sql } from "drizzle-orm";
import { defautsDuLot, LANGUES_DE_TRADUCTION, type NouvelleQuestion } from "@/lib/corpus/nouvelles";
import { ecrireLesTraductions, lignesDuLot } from "@/lib/corpus/traductions";
import { estLocale, exigerUneBaseDeQuestionsDeTricky } from "@/lib/db/cible";
import { getDb } from "@/lib/db/client";
import { questionTraduction, quizQuestion } from "@/lib/db/schema";

const args = process.argv.slice(2);
const fichier = args.find((a) => a.endsWith(".json"));
const ecrire = args.includes("--ecrire");
const DEUX_HEURES = 2 * 60 * 60 * 1000;

function sortir(message: string): never {
  console.error(message);
  process.exit(1);
}

async function ficheDuTheme(theme: string): Promise<{ id: string; title: string } | null> {
  const r = await getDb().all<{ id: string; title: string }>(sql`
    select d.id as id, d.title as title
    from document d
    join document_type dt on dt.document_id = d.id
    join entity_type t on t.id = dt.type_id
    left join quiz_question q on q.document_id = d.id
    where t.slug = ${theme}
    group by d.id
    order by count(q.id) desc
    limit 1`);
  return r[0] ?? null;
}

async function main() {
  if (!fichier) sortir("Quel lot ? npm run questions:ajouter -- lib/corpus/nouvelles/<lot>.json");
  const lot = JSON.parse(readFileSync(fichier, "utf8")) as NouvelleQuestion[];
  const defauts = defautsDuLot(lot);
  if (defauts.length) sortir(`Le lot n'est pas prêt, rien n'est écrit :\n  ${defauts.join("\n  ")}`);

  const url = exigerUneBaseDeQuestionsDeTricky(process.env.TURSO_DATABASE_URL, "Ajouter des questions");
  console.log(`${estLocale(url) ? "Base de questions LOCALE :" : "Base de questions DISTANTE :"} ${url.split("?")[0]}`);
  if (ecrire && !estLocale(url)) {
    const dossier = join("data", "sauvegardes");
    const recentes = readdirSync(dossier, { withFileTypes: true })
      .filter((f) => f.isFile() && f.name.startsWith("questions-"))
      .filter((f) => Date.now() - statSync(join(dossier, f.name)).mtimeMs < DEUX_HEURES);
    if (!recentes.length) sortir("Aucune sauvegarde de la base de questions de moins de deux heures : npm run sauvegarde, puis relancer.");
  }

  const fiches = new Map<string, string>();
  for (const theme of new Set(lot.map((q) => q.theme))) {
    const fiche = await ficheDuTheme(theme);
    if (!fiche) sortir(`Aucune fiche ne porte le thème ${theme} dans cette base.`);
    console.log(`  ${theme} → la fiche « ${fiche.title} »`);
    fiches.set(theme, fiche.id);
  }

  const existantes = await getDb().select({ id: quizQuestion.id, question: quizQuestion.question }).from(quizQuestion).all();
  const ids = new Set(existantes.map((e) => e.id));
  const enonces = new Set(existantes.map((e) => e.question.trim().toLocaleLowerCase("fr")));
  const aEcrire = lot.filter((q) => !ids.has(q.id) && !enonces.has(q.question.trim().toLocaleLowerCase("fr")));
  const laissees = lot.filter((q) => !aEcrire.includes(q));

  console.log(`\n${lot.length} question(s) dans ${fichier} — ${ecrire ? "ÉCRITURE" : "À BLANC, rien n'est écrit"} :`);
  console.log(`  ${aEcrire.length} à écrire, ${laissees.length} déjà dans la base`);
  for (const q of laissees) console.log(`  déjà là     ${q.id.slice(0, 8)} ${q.question.slice(0, 60)}`);
  for (const q of aEcrire) console.log(`  ${q.difficulty.padEnd(7)} ${q.theme.padEnd(16)} ${q.id.slice(0, 8)} ${q.question.slice(0, 60)}`);

  if (!ecrire) {
    console.log("\nPour écrire : npm run sauvegarde, puis la même commande avec --ecrire");
    return;
  }
  for (const q of aEcrire) {
    await getDb()
      .insert(quizQuestion)
      .values({
        id: q.id,
        documentId: fiches.get(q.theme)!,
        mode: "qcm",
        question: q.question,
        choices: q.choices,
        answer: q.answer,
        choiceNotes: q.choiceNotes,
        acceptedAnswers: null,
        explanation: q.explanation,
        mnemonic: q.mnemonic,
        difficulty: q.difficulty,
        factCheck: "verified",
        factCheckNote: q.factCheckNote,
        variantes: null,
      })
      .run();
  }
  const nomDuLot = basename(fichier, ".json");
  for (const langue of LANGUES_DE_TRADUCTION) {
    const traduites = aEcrire.map((q) => ({ ...q.traductions[langue], id: q.id }));
    await ecrireLesTraductions(getDb(), lignesDuLot(traduites, langue, nomDuLot));
  }
  const relues = await getDb().select({ id: quizQuestion.id }).from(quizQuestion).all();
  const presentes = new Set(relues.map((r) => r.id));
  const manquantes = aEcrire.filter((q) => !presentes.has(q.id));
  if (manquantes.length) sortir(`${manquantes.length} question(s) ne se relisent pas : ${manquantes.map((q) => q.id).join(", ")}`);
  const traductions = await getDb().select({ id: questionTraduction.questionId, langue: questionTraduction.langue }).from(questionTraduction).all();
  const traduites = new Set(traductions.map((r) => `${r.langue}:${r.id}`));
  const sansTraduction = aEcrire.flatMap((q) => LANGUES_DE_TRADUCTION.filter((l) => !traduites.has(`${l}:${q.id}`)).map((l) => `${q.id} (${l})`));
  if (sansTraduction.length) sortir(`${sansTraduction.length} traduction(s) ne se relisent pas : ${sansTraduction.join(", ")}`);
  console.log(`\n${aEcrire.length} question(s) écrite(s) et relue(s), traduction(s) comprise(s) : ${LANGUES_DE_TRADUCTION.join(", ")}.`);
}

main().catch((e) => sortir(e instanceof Error ? e.message : String(e)));
