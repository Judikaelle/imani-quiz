import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer } from "@/lib/db/schema";
import type { Confidence } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";

/**
 * L'adversaire automatique, pour jouer seul.
 *
 * Ce n'est pas un compte : la chaîne n'apparaît que dans
 * duel_session.guest_username et duel_answer.username, jamais dans
 * AUTH_USERS, et il n'a donc ni base ni session.
 */
export const DUEL_BOT_USERNAME = "bot";

/** Part de bonnes réponses. Assez bon pour que la partie ait un enjeu, assez faillible pour qu'on puisse gagner. */
const BOT_ACCURACY = 0.62;
/** Il ne répond jamais instantanément — un adversaire qui buzz à 200 ms n'est pas jouable. */
const BOT_MIN_MS = 2200;
/** …ni au-delà de cette part du chrono, pour ne pas faire attendre. */
const BOT_MAX_FRACTION = 0.7;

function seedFrom(...parts: string[]): number {
  const s = parts.join("|");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * Ce que le bot va faire sur une question, décidé par hachage plutôt qu'au
 * hasard : la fonction est appelée à chaque sondage, et un tirage aléatoire
 * changerait d'avis toutes les secondes.
 *
 * C'est ici que se décide s'il a juste — et c'est la seule exception du dépôt
 * à la règle « le serveur corrige, le client ne déclare pas ». Elle se tient :
 * le bot n'est pas un client, sa réponse est CHOISIE d'après ce verdict et non
 * l'inverse, si bien que les deux ne peuvent pas diverger. Mais l'exception
 * mérite d'être écrite, faute de quoi elle se lit comme un oubli.
 */
function botPlan(duelId: string, questionId: string, limitMs: number) {
  const h = seedFrom(duelId, questionId);
  const correct = h % 100 < BOT_ACCURACY * 100;
  const window = Math.max(1, Math.round(limitMs * BOT_MAX_FRACTION) - BOT_MIN_MS);
  const answeredAtMs = Math.min(limitMs - 200, BOT_MIN_MS + ((h >>> 7) % window));

  // La certitude penche du bon côté sans être infaillible : il lui arrive de
  // s'avancer et de se tromper, ce qui donne une courbe de calibration à
  // regarder plutôt qu'une ligne plate.
  const scale: Confidence[] = correct
    ? ["medium", "high", "high", "certain", "unsure"]
    : ["low", "unsure", "medium", "unsure", "high"];
  const confidence = scale[(h >>> 13) % scale.length];

  return { correct, answeredAtMs, confidence };
}

/**
 * Fait jouer le bot sur la question en cours, s'il n'a pas encore répondu et
 * que son moment est venu.
 *
 * Appelé depuis getDuelState, c'est-à-dire pendant le sondage de l'humain :
 * pas de tâche de fond, pas de minuterie serveur. Le bot n'existe que quand
 * quelqu'un regarde.
 */
export async function playBotTurn(
  db: DrizzleDb,
  session: { id: string; questionStartedAt: Date | null; timerSeconds: number },
  question: SessionQuestion | null,
  limitMs: number,
) {
  if (!question || !session.questionStartedAt) return;
  const elapsedMs = Date.now() - session.questionStartedAt.getTime();
  const plan = botPlan(session.id, question.id, limitMs);
  if (elapsedMs < plan.answeredAtMs) return;

  const wrong = (question.choices ?? []).filter((c) => c !== question.answer);
  const choice = plan.correct
    ? question.answer
    : (wrong[seedFrom(session.id, question.id, "choice") % Math.max(1, wrong.length)] ?? "");

  /*
   * Réponse et certitude d'un seul tenant : le bot n'a pas de raison de passer
   * par les deux temps que l'interface impose à un humain.
   *
   * `stakedAtMs` avec, et ce n'est pas une décoration. L'arbitre engage de
   * force toute ligne qui n'en porte pas — c'est ce qui fait payer le silence
   * d'un joueur qui n'a jamais noté — et la ligne du bot, insérée dans la même
   * passe, s'y faisait estampiller `chrono + 45 s`. Il payait donc quarante-
   * cinq points de saignée à chaque question, ne pouvait plus jamais gagner le
   * point de vitesse, et le projecteur annonçait qu'il avait répondu en
   * quatre-vingt-trois secondes. Vérifié en base, et chiffré : sur cinq
   * questions toutes justes, il finissait à quinze points au lieu de
   * soixante-cinq.
   *
   * Le même instant pour les deux, puisque les deux gestes n'en font qu'un.
   */
  await db
    .insert(duelAnswer)
    .values({
      duelSessionId: session.id,
      username: DUEL_BOT_USERNAME,
      questionId: question.id,
      correct: plan.correct,
      choice,
      answeredAtMs: plan.answeredAtMs,
      stakedAtMs: plan.answeredAtMs,
      confidence: plan.confidence,
    })
    .onConflictDoNothing()
    .run();
}
