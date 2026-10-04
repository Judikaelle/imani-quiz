import { and, eq } from "drizzle-orm";
import { getDb, getDuelDb } from "@/lib/db/client";
import { duelAnswer, partieReponse, quizAttempt, quizSession, statsEnvoyees } from "@/lib/db/schema";
import { isDemoQuestionId } from "@/lib/duel/demo-questions";
import { duelForParticipant } from "@/lib/duel/participation";
import { partiePourJoueur } from "@/lib/multi/salle";
import type { Confidence } from "@/lib/quiz/confidence";
import { slugsDeMatieres } from "@/lib/quiz/matieres";

/**
 * Les statistiques de quiz partagées avec Hyphe, après une partie.
 *
 * Elles partaient du navigateur, à l'écran de fin : il composait la liste de
 * ses réponses et l'envoyait, gardé par un drapeau de composant. Deux défauts
 * à la fois. Rouvrir une partie finie — depuis « Mes parties », ou en
 * rechargeant — la renvoyait, et Hyphe la comptait autant de fois. Et le
 * serveur écrivait ce qu'on lui disait, bonnes réponses comprises.
 *
 * Désormais le navigateur ne dit que « cette partie-là est finie » ; le
 * serveur relit lui-même les réponses corrigées, et ne les écrit qu'une fois
 * par joueur et par partie (table stats_envoyees).
 */

/**
 * Le seul compte dont les parties partent chez Hyphe.
 *
 * La base de contenu est celle de Pierre — son Hyphe, son historique de
 * maîtrise —, et quiz_session ne dit pas qui a répondu : les parties de Tony y
 * arrivaient comme si Pierre les avait jouées, et rien ne permettait de les en
 * retirer ensuite. Décidé le 4 octobre 2026 : seules les siennes partent.
 *
 * Écrit ici plutôt que dans un réglage : une variable oubliée en production
 * couperait l'envoi sans un mot. Les comptes de démonstration, qui
 * écrivaient eux aussi jusqu'à la 0.53.2, en sont exclus du même coup.
 */
export const COMPTE_DE_HYPHE = "pierre";

/** Comparé comme le fait findUser : sans la casse ni les espaces de bord. */
export function envoieAHyphe(username: string): boolean {
  return username.trim().toLowerCase() === COMPTE_DE_HYPHE;
}

export interface ReponseDeStats {
  questionId: string;
  correct: boolean;
  confidence?: Confidence;
}

/**
 * Écrit une séance dans quiz_session/quiz_attempt, les tables du quiz de
 * Hyphe (base partagée). Reprise de son propre submitSession, sans ses
 * revalidations, qui visent des routes que cette application n'a pas.
 */
export async function ecrireSeanceHyphe(theme: string | null, answers: ReponseDeStats[]) {
  // Une manche jouée sur le pool de démonstration ne laisse rien ici : ses
  // questionId ne correspondent à aucune ligne quiz_question, et la clé
  // étrangère de quiz_attempt les refuse — chaque duel de démo terminait donc
  // sur une erreur. Les enregistrer si elle ne les refusait pas serait pire :
  // ce sont les statistiques de quiz de Hyphe, pas celles d'un bac à sable. Le
  // duel lui-même reste intégralement conservé dans les tables duel_*.
  if (answers.length === 0 || answers.some((a) => isDemoQuestionId(a.questionId))) return null;

  // Un seul aller-retour, atomique. C'était une transaction interactive : un
  // aller-retour par question, verrou d'écriture de la base de Hyphe tenu
  // d'un bout à l'autre — et toute la table l'ouvrait au même instant, dès
  // que le récapitulatif arrivait. L'identifiant est donc tiré ici, comme le
  // ferait la valeur par défaut de la colonne.
  const db = getDb();
  const id = crypto.randomUUID();
  const score = answers.filter((a) => a.correct).length;
  await db.batch([
    db.insert(quizSession).values({ id, theme, score, total: answers.length }),
    db
      .insert(quizAttempt)
      .values(answers.map((a) => ({ sessionId: id, questionId: a.questionId, correct: a.correct, confidence: a.confidence }))),
  ]);
  return { id, score, total: answers.length };
}

export type GenreDePartie = "duel" | "partie";

/**
 * Les réponses de ce joueur à cette partie, telles que le serveur les a
 * corrigées — une par question, fausse quand elle n'a pas été donnée, comme
 * l'écran de fin les comptait.
 *
 * Null si la partie n'est pas finie, n'est pas la sienne, ou a été fabriquée
 * par le mode debug.
 */
async function mesReponses(
  genre: GenreDePartie,
  partieId: string,
  username: string,
): Promise<{ theme: string | null; reponses: ReponseDeStats[] } | null> {
  const db = getDuelDb();
  let questionIds: string[];
  let theme: string | null;
  let lignes: { questionId: string; correct: boolean; confidence: Confidence | null }[];

  if (genre === "duel") {
    const session = await duelForParticipant(db, partieId, username);
    if (!session || session.status !== "finished" || session.debug) return null;
    questionIds = session.questionIds;
    theme = session.theme;
    lignes = await db
      .select({ questionId: duelAnswer.questionId, correct: duelAnswer.correct, confidence: duelAnswer.confidence })
      .from(duelAnswer)
      .where(and(eq(duelAnswer.duelSessionId, partieId), eq(duelAnswer.username, username)))
      .all();
  } else {
    const lue = await partiePourJoueur(db, partieId, username);
    if (!lue || lue.partie.status !== "finished") return null;
    questionIds = lue.partie.questionIds;
    theme = lue.partie.theme;
    lignes = await db
      .select({ questionId: partieReponse.questionId, correct: partieReponse.correct, confidence: partieReponse.confidence })
      .from(partieReponse)
      .where(and(eq(partieReponse.partieId, partieId), eq(partieReponse.username, username)))
      .all();
  }

  const parQuestion = new Map(lignes.map((l) => [l.questionId, l]));
  const reponses = questionIds.map((questionId) => {
    const l = parQuestion.get(questionId);
    return { questionId, correct: l?.correct ?? false, confidence: l?.confidence ?? undefined };
  });
  // Les statistiques se rangent par thème, et une liste de matières n'en est
  // pas un : une partie multi-matières compte pour la culture générale.
  const matieres = slugsDeMatieres(theme);
  return { theme: matieres.length === 1 ? matieres[0] : "culture-generale", reponses };
}

/**
 * Envoie à Hyphe la séance de ce joueur pour cette partie — une fois.
 *
 * La place est réservée AVANT l'écriture, par l'index unique : deux onglets
 * qui arrivent ensemble à l'écran de fin n'écrivent qu'une séance. Si
 * l'écriture échoue ensuite (base de contenu injoignable), la réservation est
 * rendue, et la prochaine ouverture de l'écran réessaiera.
 */
export async function envoyerMesStats(genre: GenreDePartie, partieId: string, username: string) {
  // Avant toute lecture : les autres comptes n'ont rien à envoyer, et rien à
  // relire. Voir COMPTE_DE_HYPHE.
  if (!envoieAHyphe(username)) return null;
  const lu = await mesReponses(genre, partieId, username);
  if (!lu || lu.reponses.some((r) => isDemoQuestionId(r.questionId))) return null;

  const db = getDuelDb();
  const reservee = await db
    .insert(statsEnvoyees)
    .values({ genre, partieId, username })
    .onConflictDoNothing()
    .returning({ id: statsEnvoyees.id })
    .get();
  if (!reservee) return null;

  try {
    return await ecrireSeanceHyphe(lu.theme, lu.reponses);
  } catch (e) {
    await db.delete(statsEnvoyees).where(eq(statsEnvoyees.id, reservee.id)).run();
    throw e;
  }
}
