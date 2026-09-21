import { and, eq, isNull } from "drizzle-orm";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { DUEL_BOT_USERNAME, playBotTurn } from "@/lib/duel/bot";
import { lectureDe } from "@/lib/duel/lecture";
import { DUEL_STAKE_GRACE_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { getDuelDb } from "@/lib/duel/db";
import { getQuestionsByIds } from "@/lib/duel/question-pool";
import { questionTimerSeconds } from "@/lib/duel/scoring";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * L'arbitre : la seule fonction qui écrit pour faire avancer un duel.
 *
 * Elle vivait dans la lecture de l'état, si bien que LIRE faisait avancer le
 * jeu — voir son propre commentaire plus bas. La séparer n'a rien changé au
 * comportement ; elle a rendu la lecture raisonnable.
 */

/**
 * Moment the current question is settled, as an offset from questionStartedAt:
 * the later of the two answers, or the end of the clock if either player
 * hasn't answered.
 *
 * Answer times are measured client-side, so they're clamped to the clock —
 * a lagging client must not be able to push the reveal past the deadline and
 * leave the other player waiting.
 */
function turnDone(
  username: string | null,
  answers: { username: string; confidence: string | null }[],
): boolean {
  if (!username) return true;
  const answer = answers.find((a) => a.username === username);
  // Never answered: the turn stays open through the grace, and questionComplete
  // closes it. LE CHRONO NE FERME PAS LA QUESTION — c'est ce que le journal de
  // la 0.25.0 a annoncé aux joueurs et ce que la page « Le temps » du tuto leur
  // répète : passé le temps imparti, la question reste jouable et chaque
  // seconde coûte. Fermer ici au chrono sautait la saignée entière : on passait
  // à la question suivante à l'instant où elle aurait dû commencer à courir.
  if (!answer) return false;
  // Answered: the turn isn't over until they've said how sure they were.
  return answer.confidence !== null;
}

/**
 * Is the current question over for both players?
 *
 * Exportée pour être testée : c'est LA règle qui décide qu'on passe à la
 * question suivante, et elle s'est trompée pendant une semaine sans que rien
 * ne le dise — un joueur resté muet voyait la question tourner au chrono,
 * c'est-à-dire à l'instant précis où la saignée aurait dû commencer.
 *
 * Rating one's own certainty happens after the answer and off the clock — the
 * point of the rating is to commit to a claim before knowing the outcome, and
 * making it race the timer turns it into whatever can be clicked fastest. A
 * player who answered on the buzzer therefore still owes a rating, and the
 * question waits for it.
 */
export function questionComplete(
  session: { hostUsername: string; guestUsername: string | null },
  answers: { username: string; confidence: string | null }[],
  elapsedMs: number,
  limitMs: number,
): boolean {
  if (elapsedMs >= limitMs + DUEL_STAKE_GRACE_SECONDS * 1000) return true;
  // Plus de `timeUp` ici : le chrono ne ferme plus rien, seule la grâce
  // ci-dessus le fait. C'est la ligne au-dessus qui est désormais la seule
  // porte temporelle.
  return turnDone(session.hostUsername, answers) && turnDone(session.guestUsername, answers);
}

/**
 * Qui arbitre, sur son propre sondage.
 *
 * Les deux joueurs sondaient chacun une fois par seconde, et chacun faisait
 * tourner l'arbitre : deux fois le même travail, deux fois les mêmes écritures
 * à chaque tour de question. L'hôte suffit — c'est déjà lui qui donne le
 * rythme du projecteur.
 *
 * L'invité reste un filet, et c'est tout l'objet de la dernière condition : si
 * l'hôte ferme son onglet au milieu d'une question, plus personne ne la
 * fermerait, et le duel resterait ouvert indéfiniment. Passé le temps imparti
 * et sa grâce, l'invité reprend donc la main. On perd au pire quelques
 * secondes de réactivité dans un cas qui ne devrait pas arriver, contre la
 * moitié des écritures dans le cas normal.
 */
export function doitArbitrer(
  session: {
    hostUsername: string;
    guestUsername: string | null;
    questionStartedAt: Date | null;
    timerSeconds: number;
  },
  arbitre: string,
  maintenantMs: number,
): boolean {
  if (session.hostUsername === arbitre) return true;
  // Personne d'autre que les deux joueurs. La route vérifie bien la
  // participation, mais *après* avoir arbitré : un connecté étranger au duel
  // faisait tourner la partie des autres avant de recevoir son 403. On
  // autorise, puis on agit — pas l'inverse.
  if (session.guestUsername !== arbitre) return false;
  if (!session.questionStartedAt) return false;
  const ecoule = maintenantMs - session.questionStartedAt.getTime();
  // `timerSeconds` et non la durée propre à la question : le filet n'a pas
  // besoin d'être au millimètre, et lire la question ici serait exactement la
  // lecture qu'on cherche à éviter.
  return ecoule > (session.timerSeconds + DUEL_STAKE_GRACE_SECONDS) * 1000;
}

/**
 * The single endpoint the client polls (every 1s) while a duel is in
 * progress — it both reports state AND acts as the referee: once the current
 * question is settled and its reveal has been shown, it advances the duel
 * before responding. The `currentIndex` WHERE guard on the UPDATE makes this
 * safe if both players' polls happen to race — whichever commits first wins,
 * the other's update matches zero rows and just re-reads the fresh state.
 */
/**
 * Fait avancer la partie : le bot joue s'il doit jouer, et la question tourne
 * si elle est réglée. C'est la seule fonction qui écrit pour faire progresser
 * un duel.
 *
 * Elle vivait à l'intérieur de getDuelState, si bien que LIRE l'état faisait
 * avancer le jeu. À deux joueurs cela passe — deux sondages se disputent
 * l'arbitrage chaque seconde, et la garde sur currentIndex fait que seul le
 * premier commit. Mais l'arbitrage se trouvait multiplié par le nombre de
 * lecteurs, ce qui interdit toute montée en charge, et rendait la lecture
 * impossible à raisonner : on ne pouvait pas observer une partie sans la
 * pousser.
 *
 * La séparer ne change rien au comportement aujourd'hui — la route appelle
 * l'un puis l'autre. Elle ouvre en revanche la porte : un arbitre appelé par
 * un ordonnanceur, par un flux poussé, ou par les écritures des joueurs, sans
 * rien réécrire de la lecture.
 */
export async function refereeDuel(duelId: string, arbitre?: string): Promise<void> {
  const db = getDuelDb();
  let session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return;
  if (arbitre !== undefined && !doitArbitrer(session, arbitre, Date.now())) return;

  // The question currently on screen, loaded before the referee runs because
  // its own length decides how long it stays open.
  let question: SessionQuestion | null =
    session.status === "playing"
      ? ((await getQuestionsByIds([session.questionIds[session.currentIndex]])).get(
          session.questionIds[session.currentIndex],
        ) ?? null)
      : null;
  let limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;

  // Le bot joue ici, avant l'arbitrage : sa réponse doit être en base au
  // moment où l'on décide si la question est réglée, faute de quoi elle
  // resterait ouverte jusqu'à expiration du chrono à chaque tour.
  if (session.status === "playing" && session.guestUsername === DUEL_BOT_USERNAME) {
    await playBotTurn(db, session, question, limitMs);
  }

  if (session.status === "playing" && session.questionStartedAt) {
    const currentQuestionId = session.questionIds[session.currentIndex];
    const currentAnswers = await db
      .select({ username: duelAnswer.username, confidence: duelAnswer.confidence })
      .from(duelAnswer)
      .where(and(eq(duelAnswer.duelSessionId, duelId), eq(duelAnswer.questionId, currentQuestionId)))
      .all();
    const elapsedMs = Date.now() - session.questionStartedAt.getTime();

    // Both players must be done — answered and rated, or out of time without
    // answering. One player finishing never moves the duel on by itself.
    if (questionComplete(session, currentAnswers, elapsedMs, limitMs)) {
      // Une réponse que le chrono ferme sans qu'on l'ait notée est engagée de
      // force, à l'instant où la grâce expire. Sans ce trait, ne jamais noter
      // sa certitude serait gratuit : on éviterait la saignée en renonçant à
      // un bonus qui peut valoir zéro. Le silence coûte donc le temps qu'il
      // aura duré.
      await db
        .update(duelAnswer)
        .set({ stakedAtMs: limitMs + DUEL_STAKE_GRACE_SECONDS * 1000 })
        .where(
          and(
            eq(duelAnswer.duelSessionId, duelId),
            eq(duelAnswer.questionId, currentQuestionId),
            isNull(duelAnswer.stakedAtMs),
          ),
        )
        .run();
      const nextIndex = session.currentIndex + 1;
      const isLast = nextIndex >= session.questionIds.length;
      // L'énoncé qui vient décide de son propre temps de lecture, donc on le
      // charge AVANT de dater son départ. Le navigateur appliquera la même
      // fonction au même texte : les deux tombent sur le même instant.
      const suivant = isLast
        ? ""
        : ((await getQuestionsByIds([session.questionIds[nextIndex]])).get(session.questionIds[nextIndex])?.question ??
          "");
      await db
        .update(duelSession)
        // revealStartedAt is deliberately left null here: the reveal waits to
        // be started rather than beginning the instant the last answer lands.
        // A duel that ends on a question you agonised over shouldn't cut
        // straight to the verdict.
        .set(
          isLast
            ? { status: "finished" as const }
            : // Pas de décompte entre deux questions, mais le même temps de
              // lecture : l'énoncé s'écrit, puis les propositions arrivent avec
              // le chrono.
              { currentIndex: nextIndex, questionStartedAt: nextWholeSecond(Date.now() + lectureDe(suivant)) },
        )
        .where(and(eq(duelSession.id, duelId), eq(duelSession.currentIndex, session.currentIndex)))
        .run();
      session = (await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get()) ?? session;
      question =
        session.status === "playing"
          ? ((await getQuestionsByIds([session.questionIds[session.currentIndex]])).get(
              session.questionIds[session.currentIndex],
            ) ?? null)
          : null;
      limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;
    }
  }
}

