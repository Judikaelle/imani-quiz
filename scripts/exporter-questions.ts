/**
 * Sort tout le corpus de questions dans deux fichiers à partager.
 *
 * « Partage-moi les questions » n'avait pas de réponse : les énoncés vivent
 * dans la base de contenu de Hyphe, et les lire demandait une console et du
 * SQL. Le format des fichiers et son pourquoi sont dans
 * lib/depot/export-questions.ts ; ce script ne fait que lire et écrire.
 *
 * Il LIT, et rien d'autre. La base de contenu appartient à Hyphe — voir
 * lib/db/cible.ts.
 *
 * DEUX SOURCES, et la seconde est souvent la seule praticable :
 *
 *   npx tsx --env-file=.env.local scripts/exporter-questions.ts
 *   npm run questions:export -- --sauvegarde <dossier>
 *
 * La première lit une base vivante, nommée par le fichier d'environnement.
 * La seconde lit une sauvegarde quotidienne de Hyphe — un dossier de JSON,
 * un par table — et ne demande AUCUN secret. C'est ce qui compte : l'adresse
 * de la base de contenu est marquée « Sensitive » chez Vercel, donc elle ne
 * se relit plus, par personne, CLI comprise.
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import {
  depuisUneSauvegarde,
  enCsv,
  enJson,
  nomDExport,
  type QuestionExportee,
  type TablesDeSauvegarde,
} from "@/lib/depot/export-questions";

/** Où atterrissent les fichiers — ignoré par git : ce sont des sorties, pas des sources. */
const DOSSIER = "exports";

/** Les tables qu'une sauvegarde doit porter pour qu'on en tire un export. */
const TABLES = ["quiz_question", "document", "entity_type", "document_type"] as const;

function usage(quoi: string): never {
  throw new Error(
    [
      quoi,
      "",
      "Deux façons d'exporter :",
      "  npx tsx --env-file=.env.local scripts/exporter-questions.ts   # une base vivante",
      "  npm run questions:export -- --sauvegarde <dossier>            # une sauvegarde Hyphe",
      "",
      "La sauvegarde est un dossier contenant quiz_question.json, document.json,",
      "entity_type.json et document_type.json — par exemple l'un des dossiers datés",
      "de .data/sauvegardes/ chez Hyphe. Elle ne demande aucun secret.",
    ].join("\n"),
  );
}

/** Le dossier passé après --sauvegarde, s'il y en a un. */
function dossierDeSauvegarde(argv: readonly string[]): string | null {
  const i = argv.indexOf("--sauvegarde");
  if (i === -1) return null;
  const dossier = argv[i + 1];
  if (!dossier || dossier.startsWith("--")) usage("--sauvegarde attend un dossier.");
  return dossier;
}

function lireLaSauvegarde(dossier: string): TablesDeSauvegarde {
  const tables = {} as Record<string, Record<string, unknown>[]>;
  for (const table of TABLES) {
    const chemin = join(dossier, `${table}.json`);
    try {
      tables[table] = JSON.parse(readFileSync(chemin, "utf8")) as Record<string, unknown>[];
    } catch (e) {
      // Nommer LE FICHIER qui manque : une sauvegarde incomplète et un chemin
      // qui n'existe pas donnent sinon le même message, et on cherche le
      // mauvais problème.
      usage(`Sauvegarde illisible : ${chemin} — ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return tables as unknown as TablesDeSauvegarde;
}

async function depuisLaBase(): Promise<QuestionExportee[]> {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) usage("TURSO_DATABASE_URL n'est pas déclarée : aucune base de contenu à lire.");

  // Avant de lire : laquelle. Un export de la base de démarrage rapide et un
  // export du corpus de Hyphe portent le même nom de fichier et se ressemblent
  // — seul le nombre de questions les distingue, et il faut l'avoir sous les
  // yeux AVANT d'envoyer le fichier à quelqu'un.
  console.log(url.startsWith("file:") ? "Base de contenu LOCALE :" : "Base de contenu DISTANTE :", url.split("?")[0]);

  const lignes = await getDb()
    .select({
      id: quizQuestion.id,
      mode: quizQuestion.mode,
      enonce: quizQuestion.question,
      reponse: quizQuestion.answer,
      choix: quizQuestion.choices,
      reponsesAcceptees: quizQuestion.acceptedAnswers,
      notesParChoix: quizQuestion.choiceNotes,
      explication: quizQuestion.explanation,
      astuce: quizQuestion.mnemonic,
      difficulte: quizQuestion.difficulty,
      variantes: quizQuestion.variantes,
      verification: quizQuestion.factCheck,
      noteDeVerification: quizQuestion.factCheckNote,
      image: quizQuestion.image,
      creeeLe: quizQuestion.createdAt,
      fiche: document.title,
      // Les thèmes de la fiche, comme dans Debug › Corpus : une question n'en
      // porte pas, sa fiche oui.
      themes: sql<string | null>`(
        select group_concat(distinct ${entityType.slug})
        from ${documentType}
        join ${entityType} on ${entityType.id} = ${documentType.typeId}
        where ${documentType.documentId} = ${quizQuestion.documentId}
      )`,
    })
    .from(quizQuestion)
    .innerJoin(document, eq(document.id, quizQuestion.documentId))
    .orderBy(document.title, quizQuestion.question)
    .all();

  return lignes.map((l) => ({
    ...l,
    creeeLe: l.creeeLe ? l.creeeLe.toISOString().slice(0, 10) : null,
  }));
}

async function main() {
  const dossier = dossierDeSauvegarde(process.argv.slice(2));
  let questions: QuestionExportee[];
  if (dossier) {
    console.log("Sauvegarde :", dossier);
    questions = depuisUneSauvegarde(lireLaSauvegarde(dossier));
  } else {
    questions = await depuisLaBase();
  }

  mkdirSync(DOSSIER, { recursive: true });
  const quand = new Date();
  const ecrits = [
    [nomDExport(quand, "csv"), enCsv(questions)],
    [nomDExport(quand, "json"), enJson(questions)],
  ].map(([nom, contenu]) => {
    const chemin = join(DOSSIER, nom);
    writeFileSync(chemin, contenu, "utf8");
    return chemin;
  });

  const fiches = new Set(questions.map((q) => q.fiche)).size;
  console.log(`${questions.length} questions, ${fiches} fiches :`);
  for (const chemin of ecrits) console.log("  ", chemin);
  if (!dossier && process.env.TURSO_DATABASE_URL?.startsWith("file:")) {
    console.log(
      "\nC'est la base LOCALE — celle du démarrage rapide, pas le corpus de Hyphe.\n" +
        "Pour le corpus entier : --sauvegarde <dossier d'une sauvegarde Hyphe>.",
    );
  }
}

main();
