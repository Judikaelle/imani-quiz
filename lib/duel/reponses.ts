import { and, eq, isNull } from "drizzle-orm";
import { duelAnswer } from "@/lib/db/schema";
import { propositionRecevable, tempsRetenu } from "@/lib/duel/chrono";
import { getDuelDb } from "@/lib/duel/db";
import { duelForParticipant } from "@/lib/duel/participation";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import { choixRecevable } from "@/lib/quiz/choix";
import { type Confidence, estConfiance } from "@/lib/quiz/confidence";
import { answerMatches } from "@/lib/quiz/match";

/**
 * Ce qu'un joueur dépose pendant sa question : la proposition, puis la
 * certitude qui l'engage.
 *
 * Deux gestes et deux moments, et c'est le second qui referme le tour — voir
 * les commentaires de chacun. Les deux se gardent ici plutôt que dans
 * l'interface : une action serveur est une adresse comme une autre.
 */

/**
 * Records — or replaces — a player's answer to the current question.
 *
 * An answer can be changed for as long as the clock runs and the player
 * hasn't rated it: the pick is a working choice, the rating is what commits
 * it. The recorded timestamp moves with each change, so hesitating costs the
 * speed bonus rather than being free.
 *
 * Both conditions are enforced here and not only in the UI: `setWhere` keeps
 * a rated answer immutable, and the deadline is re-derived from the server's
 * own clock, so a late or replayed call changes nothing.
 *
 * The caller says only *what* was answered. Whether it was right, and how
 * long it took, are decided here — see below.
 */
export async function submitDuelAnswer(
  duelId: string,
  username: string,
  questionId: string,
  choice: string,
  annonceMs?: number,
) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "playing" || !session.questionStartedAt) return;
  if (session.questionIds[session.currentIndex] !== questionId) return;

  const question = (await getQuestionsByIds([questionId])).get(questionId) ?? null;
  if (!question) return;
  // Le choix revient à l'adversaire au projecteur : voir choixRecevable.
  if (!choixRecevable(question, choice)) return;
  const limitMs = questionTimerSeconds(question, session) * 1000;
  // Negative during the pre-question countdown, when questionStartedAt is
  // deliberately in the future — floored below rather than rejected, since a
  // pick made on the "3, 2, 1" is just a very fast one.
  const elapsedMs = Date.now() - session.questionStartedAt.getTime();
  // Passé le chrono, la saignée court et la question reste jouable — voir
  // propositionRecevable.
  if (!propositionRecevable(elapsedMs, limitMs)) return;

  // Graded here rather than trusted from the caller. `correct` and the
  // elapsed time used to be computed in the browser and sent along, which
  // made the whole scoring engine downstream of two values a player
  // controls: a hand-made call claiming a right answer at 0 ms scored the
  // full speed bonus on every question. The question was already being
  // loaded to derive the deadline, so grading with it costs nothing extra.
  // Same comparisons the UI makes (components/quiz/duel-play.tsx), so the
  // verdict shown on screen is still the one recorded.
  const correct =
    question.mode === "qcm"
      ? choice === question.answer
      : answerMatches(choice, question.answer, question.acceptedAnswers);
  // Le temps du navigateur, borné par celui du serveur (voir tempsRetenu).
  const answeredAtMs = Math.min(tempsRetenu(annonceMs, elapsedMs), limitMs);

  await db
    .insert(duelAnswer)
    .values({ duelSessionId: duelId, username, questionId, correct, choice, answeredAtMs, confidence: null })
    .onConflictDoUpdate({
      target: [duelAnswer.duelSessionId, duelAnswer.username, duelAnswer.questionId],
      set: { correct, choice, answeredAtMs },
      setWhere: isNull(duelAnswer.confidence),
    })
    .run();
}

/**
 * Starts the reveal. Shared, like everything else about it: one of you
 * presses, both screens leave the end-of-duel card together.
 *
 * The guard makes it idempotent — a second press, or the other player
 * pressing at the same moment, doesn't restart the first question's beats.
 */

/**
 * Note une réponse déjà donnée — et c'est ce geste qui referme le tour.
 *
 * Séparé de submitDuelAnswer parce que les deux moments ne mesurent pas la
 * même chose : answeredAtMs date la proposition, et c'est elle que le point de
 * vitesse départage ; stakedAtMs date l'engagement, et c'est lui que le chrono
 * regarde.
 *
 * La notation était hors chrono, avec quarante-cinq secondes de grâce. Elle ne
 * l'est plus : le temps court jusqu'à l'engagement, et ce qui dépasse le temps
 * imparti se paie (voir saigneePour dans lib/duel/scoring.ts). Hésiter sur son
 * annonce est un choix comme un autre, il a maintenant un prix.
 *
 * Trois gardes, et il en faut trois. `confidence IS NULL` interdit de réviser
 * son annonce ; le tour ouvert et la question courante interdisent d'en poser
 * une une fois le verdict connu. La première seule ne suffisait pas : une
 * réponse que la grâce a engagée de force garde `confidence` nulle, si bien
 * qu'un appel tardif — le projecteur ouvert, ou la partie finie — venait la
 * noter en sachant déjà si elle était juste, et réécrivait `stakedAtMs` au
 * passage, effaçant la saignée que le silence avait coûtée.
 *
 * Mêmes gardes que submitDuelAnswer, et pour la même raison : une action
 * serveur est une adresse comme une autre, et l'interface qui n'offre le
 * bouton qu'au bon moment ne ferme rien.
 */
export async function setDuelConfidence(
  duelId: string,
  username: string,
  questionId: string,
  confidence: Confidence,
  annonceMs?: number,
) {
  // Voir estConfiance : une valeur inconnue rendrait le score des deux NaN.
  if (!estConfiance(confidence)) return;
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "playing") return;
  if (session.questionIds[session.currentIndex] !== questionId) return;
  // C'est ce geste qui date le tour — voir tempsDeReponse dans
  // lib/duel/scoring.ts. Le navigateur l'annonce, le serveur le borne.
  const stakedAtMs = session.questionStartedAt
    ? tempsRetenu(annonceMs, Date.now() - session.questionStartedAt.getTime())
    : null;
  await db
    .update(duelAnswer)
    .set({ confidence, stakedAtMs })
    .where(
      and(
        eq(duelAnswer.duelSessionId, duelId),
        eq(duelAnswer.username, username),
        eq(duelAnswer.questionId, questionId),
        isNull(duelAnswer.confidence),
      ),
    )
    .run();
}

