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
 * Usage — ce script ne charge aucun fichier d'environnement, et c'est le
 * fichier qui choisit la base :
 *
 *   npx tsx --env-file=.env.local scripts/exporter-questions.ts
 *
 * Pas de top-level await : tsx transpile en CJS.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { document, documentType, entityType, quizQuestion } from "@/lib/db/schema";
import { enCsv, enJson, nomDExport, type QuestionExportee } from "@/lib/depot/export-questions";

/** Où atterrissent les fichiers — ignoré par git : ce sont des sorties, pas des sources. */
const DOSSIER = "exports";

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    // Dire COMMENT, pas seulement QUOI — même raison que lib/db/migrate-duel.ts :
    // le fichier d'environnement est le choix de la base, et rien sur la ligne
    // de commande ne le dit.
    throw new Error(
      [
        "TURSO_DATABASE_URL n'est pas déclarée : aucune base de contenu à lire.",
        "",
        "Ce script ne charge aucun fichier d'environnement — nommer celui qu'on vise :",
        "  npx tsx --env-file=.env.local scripts/exporter-questions.ts",
      ].join("\n"),
    );
  }

  // Avant de lire : laquelle. Un export de la base de démarrage rapide et un
  // export du corpus de Hyphe portent le même nom de fichier et se ressemblent
  // — seul le nombre de questions les distingue, et il faut l'avoir sous les
  // yeux AVANT d'envoyer le fichier à quelqu'un.
  const locale = url.startsWith("file:");
  console.log(locale ? "Base de contenu LOCALE :" : "Base de contenu DISTANTE :", url.split("?")[0]);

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

  const questions: QuestionExportee[] = lignes.map((l) => ({
    ...l,
    creeeLe: l.creeeLe ? l.creeeLe.toISOString().slice(0, 10) : null,
  }));

  mkdirSync(DOSSIER, { recursive: true });
  const ecrits = [
    [nomDExport(new Date(), "csv"), enCsv(questions)],
    [nomDExport(new Date(), "json"), enJson(questions)],
  ].map(([nom, contenu]) => {
    const chemin = join(DOSSIER, nom);
    writeFileSync(chemin, contenu, "utf8");
    return chemin;
  });

  console.log(`${questions.length} questions exportées :`);
  for (const chemin of ecrits) console.log("  ", chemin);
  if (locale) {
    console.log(
      "\nC'est la base LOCALE — celle du démarrage rapide, pas le corpus de Hyphe.\n" +
        "Pour le corpus entier, viser le fichier d'environnement qui déclare la base distante.",
    );
  }
}

main();
