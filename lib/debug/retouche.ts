import { and, desc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db/client";
import { questionRetouche, quizQuestion } from "@/lib/db/schema";
import { viderCacheQuestions } from "@/lib/duel/cache-questions";
import { getDuelDb } from "@/lib/duel/db";
import {
  type Champ,
  changementsEntre,
  type EtatQuestion,
  resumerRetouche,
  type ResultatRetouche,
  type Saisie,
  valider,
  versionDe,
} from "./retouche-regles";

export type { ResultatRetouche } from "./retouche-regles";

/**
 * Retoucher une question depuis Debug › Corpus : l'écriture.
 *
 * C'est le seul endroit où Tricky Quiz écrit une question. Elle vit dans la
 * base de contenu, qui est celle de Hyphe : Hyphe la joue aussi, et voit la
 * retouche aussitôt. La trace, elle, va dans la base de jeu
 * (`question_retouche`), parce que Hyphe ne garde aucun historique de ses
 * questions et que la retouche est un geste de l'équipe de Tricky Quiz.
 *
 * Les deux écritures ne sont pas dans une même transaction : elles visent
 * deux bases. La question d'abord, la trace ensuite — une trace sans
 * retouche mentirait, une retouche sans trace se voit encore dans la base.
 */

export async function lireEtat(id: string): Promise<{ etat: EtatQuestion; version: string } | null> {
  const ligne = await getDb()
    .select({
      mode: quizQuestion.mode,
      question: quizQuestion.question,
      answer: quizQuestion.answer,
      choices: quizQuestion.choices,
      choiceNotes: quizQuestion.choiceNotes,
      acceptedAnswers: quizQuestion.acceptedAnswers,
      explanation: quizQuestion.explanation,
      mnemonic: quizQuestion.mnemonic,
      difficulty: quizQuestion.difficulty,
      variantes: quizQuestion.variantes,
    })
    .from(quizQuestion)
    .where(eq(quizQuestion.id, id))
    .get();
  if (!ligne) return null;
  const etat: EtatQuestion = { ...ligne };
  return { etat, version: versionDe(etat) };
}

/**
 * Juge la saisie, vérifie que personne n'a retouché la question depuis
 * qu'elle a été ouverte, puis écrit ce qui change — et seulement ça.
 *
 * `username` vient de la session, vérifiée par l'action : ce module ne la
 * relit pas, comme le reste de lib/.
 */
export async function retoucherQuestion(
  username: string,
  id: string,
  version: string,
  saisie: Saisie,
): Promise<ResultatRetouche> {
  const lu = await lireEtat(id);
  if (!lu) return { ok: false, erreurs: ["Cette question n'existe plus dans la base."] };
  if (lu.version !== version) {
    return {
      ok: false,
      erreurs: ["La question a changé depuis l'ouverture de ce formulaire. Recharge la page, et refais la retouche sur la version à jour."],
    };
  }

  const jugee = valider(saisie, lu.etat.mode);
  if ("erreurs" in jugee) return { ok: false, erreurs: jugee.erreurs };

  const changements = changementsEntre(lu.etat, jugee.etat);
  const champs = Object.keys(changements) as Champ[];
  if (champs.length === 0) return { ok: true, champs };

  const valeurs = Object.fromEntries(champs.map((c) => [c, jugee.etat[c]]));
  await getDb().update(quizQuestion).set(valeurs).where(eq(quizQuestion.id, id)).run();
  await getDuelDb().insert(questionRetouche).values({ questionId: id, username, changements }).run();

  // Les parties gardent leurs questions une minute en mémoire : la suivante
  // doit lire la retouche, pas l'ancien texte.
  viderCacheQuestions();
  return { ok: true, champs };
}

/**
 * Rend à la file des « à vérifier » une question que Hyphe avait signalée à
 * tort.
 *
 * La relecture automatique de Hyphe signale une question dont la réponse ne
 * se retrouve pas dans l'article cité : souvent un synonyme ou un tableau, un
 * faux positif. La lever ne la dit pas vérifiée — rien ne l'a été —, elle la
 * remet dans la file, où le prochain lot la reprendra sur pièces. La note
 * part avec le signalement, et le journal garde les deux.
 */
export async function leverSignalement(username: string, id: string): Promise<{ ok: true } | { ok: false; erreurs: string[] }> {
  const ligne = await getDb()
    .select({ factCheck: quizQuestion.factCheck, factCheckNote: quizQuestion.factCheckNote })
    .from(quizQuestion)
    .where(eq(quizQuestion.id, id))
    .get();
  if (!ligne) return { ok: false, erreurs: ["Cette question n'existe plus dans la base."] };
  if (ligne.factCheck !== "flagged") {
    return { ok: false, erreurs: ["Cette question n'est plus signalée : quelqu'un l'a déjà traitée."] };
  }
  await getDb()
    .update(quizQuestion)
    .set({ factCheck: "unverified", factCheckNote: null })
    .where(and(eq(quizQuestion.id, id), eq(quizQuestion.factCheck, "flagged")))
    .run();
  await getDuelDb()
    .insert(questionRetouche)
    .values({
      questionId: id,
      username,
      changements: {
        factCheck: { avant: "flagged", apres: "unverified" },
        factCheckNote: { avant: ligne.factCheckNote, apres: null },
      },
    })
    .run();
  return { ok: true };
}

export interface RetoucheResumee {
  username: string;
  createdAt: Date;
  /** Les colonnes écrites, par leur nom de schéma. */
  champs: string[];
  /** Les mêmes, telles que l'écran les dit — voir resumerRetouche. */
  quoi: string[];
}

/** Les dernières retouches de chaque question demandée, la plus récente d'abord. */
export async function dernieresRetouches(ids: string[], parQuestion = 3): Promise<Map<string, RetoucheResumee[]>> {
  const parId = new Map<string, RetoucheResumee[]>();
  if (ids.length === 0) return parId;
  const lignes = await getDuelDb()
    .select({
      questionId: questionRetouche.questionId,
      username: questionRetouche.username,
      createdAt: questionRetouche.createdAt,
      changements: questionRetouche.changements,
    })
    .from(questionRetouche)
    .where(inArray(questionRetouche.questionId, ids))
    .orderBy(desc(questionRetouche.createdAt), desc(questionRetouche.id))
    .all();
  for (const l of lignes) {
    const liste = parId.get(l.questionId) ?? [];
    if (liste.length < parQuestion) liste.push({
        username: l.username,
        createdAt: l.createdAt,
        champs: Object.keys(l.changements),
        quoi: resumerRetouche(l.changements),
      });
    parId.set(l.questionId, liste);
  }
  return parId;
}
