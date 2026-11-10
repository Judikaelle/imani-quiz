/**
 * Les cent questions dessinées, telles que Pierre peut les ajouter à la base
 * de Hyphe (Tony, 28 octobre 2026). Tricky Quiz n'écrit pas de questions dans
 * cette base : ce fichier est la passation.
 *
 *   npx tsx lib/dessins/pour-hyphe.ts > questions.json
 *
 * Les champs suivent les colonnes de `quiz_question` (lib/quiz/queries.ts) :
 * `question`, `choices`, `answer`, `explanation`, `mnemonic`. L'astuce garde
 * son crochet à part (`crochet`) : la convention de Hyphe le met en capitales
 * (« SATURne est SATURée »), et un crochet d'une demi-phrase ne s'écrit pas
 * tout en capitales — c'est à la relecture de choisir. `aVerifier` dit ce qui
 * doit passer sur une source avant d'entrer dans la base. Une fois une
 * question entrée, son dessin s'affiche de lui-même : il la retrouve par son
 * énoncé (lib/dessins/catalogue.ts).
 */

import { QUESTIONS_DESSINEES } from "@/lib/dessins/catalogue";

export interface QuestionPourHyphe {
  question: string;
  choices: string[];
  answer: string;
  explanation: string;
  mnemonic: string;
  crochet: string;
  dessin: string;
  aVerifier: string | null;
}

export function questionsPourHyphe(): QuestionPourHyphe[] {
  return QUESTIONS_DESSINEES.map((q) => ({
    question: q.question,
    choices: [...q.choix],
    answer: q.bonne,
    explanation: q.info,
    mnemonic: q.phrase.replace(/\[([^\]]+)\]/, "$1"),
    crochet: q.phrase.match(/\[([^\]]+)\]/)?.[1] ?? "",
    dessin: q.dessin,
    aVerifier: q.aVerifier && q.aVerifier !== "rien" ? q.aVerifier : null,
  }));
}

// Lancé directement : le JSON sur la sortie standard.
if (process.argv[1]?.endsWith("pour-hyphe.ts")) process.stdout.write(`${JSON.stringify(questionsPourHyphe(), null, 2)}\n`);
