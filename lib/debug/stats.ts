import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { quizQuestion } from "@/lib/db/schema";
import { getDuelDb } from "@/lib/duel/db";
import { duelAnswer, duelSession } from "@/lib/db/schema";

/**
 * L'état du corpus et du jeu, en chiffres.
 *
 * Ce sont les nombres qu'on redemande à chaque fois qu'une question se pose :
 * combien de questions, combien de vérifiées, combien portent leur astuce.
 * Les avoir sous les yeux évite d'ouvrir une console pour les recompter.
 */
export interface CorpusStats {
  questions: number;
  verifiees: number;
  signalees: number;
  avecAstuce: number;
  avecExplication: number;
  /** Questions vérifiées auxquelles il manque encore une astuce — le travail restant. */
  verifieesSansAstuce: number;
}

export interface JeuStats {
  duels: number;
  duelsTermines: number;
  reponses: number;
  bonnesReponses: number;
}

const compte = (condition?: ReturnType<typeof sql>) =>
  condition
    ? sql<number>`sum(case when ${condition} then 1 else 0 end)`
    : sql<number>`count(*)`;

export async function getCorpusStats(): Promise<CorpusStats> {
  const db = getDb();
  const [row] = await db
    .select({
      questions: compte(),
      verifiees: compte(sql`${quizQuestion.factCheck} = 'verified'`),
      signalees: compte(sql`${quizQuestion.factCheck} = 'flagged'`),
      avecAstuce: compte(sql`${quizQuestion.mnemonic} is not null and trim(${quizQuestion.mnemonic}) <> ''`),
      avecExplication: compte(sql`${quizQuestion.explanation} is not null and trim(${quizQuestion.explanation}) <> ''`),
      verifieesSansAstuce: compte(
        sql`${quizQuestion.factCheck} = 'verified' and (${quizQuestion.mnemonic} is null or trim(${quizQuestion.mnemonic}) = '')`,
      ),
    })
    .from(quizQuestion)
    .all();
  return row ?? { questions: 0, verifiees: 0, signalees: 0, avecAstuce: 0, avecExplication: 0, verifieesSansAstuce: 0 };
}

export async function getJeuStats(): Promise<JeuStats> {
  const db = getDuelDb();
  const [duels] = await db
    .select({
      duels: compte(),
      duelsTermines: compte(sql`${duelSession.status} = 'finished'`),
    })
    .from(duelSession)
    .all();
  const [reponses] = await db
    .select({ reponses: compte(), bonnesReponses: compte(sql`${duelAnswer.correct} = 1`) })
    .from(duelAnswer)
    .all();
  return { ...(duels ?? { duels: 0, duelsTermines: 0 }), ...(reponses ?? { reponses: 0, bonnesReponses: 0 }) };
}
