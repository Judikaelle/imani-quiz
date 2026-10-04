import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { isDemoUsername } from "@/lib/auth/demo";
import { BOT_AVATAR } from "@/lib/duel/avatars";
import { BORNES, borner } from "@/lib/duel/bornes";
import { DUEL_BOT_USERNAME } from "@/lib/duel/bot";
import { DUEL_TIMER_SECONDS, nextWholeSecond } from "@/lib/duel/chrono";
import { codeUnique } from "@/lib/duel/code";
import { pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { getQuestionsByIds, pickDuelQuestions } from "@/lib/duel/question-pool";
import { getDuelDb } from "@/lib/duel/db";
import type { Confidence } from "@/lib/quiz/confidence";

/**
 * Faire naître un duel : le tirage des questions, le code à partager, et les
 * deux portes de mise au point qui montent une partie déjà écrite.
 */

/** Exported for lib/duel/match.ts, which creates duel_session rows (match rounds) the same way createDuel does. */
export async function uniqueCode(db: DrizzleDb): Promise<string> {
  return codeUnique(
    async (code) =>
      !!(await db.select({ id: duelSession.id }).from(duelSession).where(eq(duelSession.code, code)).get()),
    "duel",
  );
}


export interface CreateDuelOptions {
  count?: number;
  mode?: "qcm" | "libre";
  timerSeconds?: number;
  theme?: string | null;
  /** Duel d'entraînement : l'adversaire est le bot, déjà présent et déjà prêt. */
  againstBot?: boolean;
}

export async function createDuel(hostUsername: string, options: CreateDuelOptions = {}) {
  const isDemo = isDemoUsername(hostUsername);
  const { theme = null, againstBot = false } = options;
  // Bornés ici, et non seulement par les crans de l'écran — voir lib/duel/bornes.ts.
  const count = borner(options.count ?? BORNES.questions.defaut, BORNES.questions);
  const timerSeconds = borner(options.timerSeconds ?? DUEL_TIMER_SECONDS, BORNES.chrono);
  // Demo accounts never touch quiz_question/document — see lib/duel/demo-questions.ts.
  // Their small pool isn't themed either, so a "Texte libre"/theme pick is
  // silently dropped back to qcm/unthemed rather than surfaced as an error.
  const mode = isDemo ? "qcm" : (options.mode ?? "qcm");
  const db = getDuelDb();
  const questionIds = isDemo ? pickDemoQuestionIds(count) : await pickDuelQuestions(count, mode, theme);
  if (questionIds.length === 0) throw new Error("Aucune question disponible pour ce thème/mode.");
  const code = await uniqueCode(db);
  const session = await db
    .insert(duelSession)
    .values({
      code,
      hostUsername,
      questionIds,
      mode,
      timerSeconds,
      theme: isDemo ? null : theme,
      // Le bot est là et prêt d'emblée : il n'y a personne à attendre, un
      // seul clic sur « Je suis prêt » lance la partie.
      ...(againstBot ? { guestUsername: DUEL_BOT_USERNAME, guestReady: true, guestAvatar: BOT_AVATAR } : {}),
    })
    .returning()
    .get();
  return { id: session.id, code: session.code };
}

/**
 * Un duel sur des questions choisies, contre le bot.
 *
 * Réservé au mode debug : c'est le seul chemin qui permette de voir une
 * question précise rendue en jeu — sa longueur dans la carte, ses propositions
 * dans la grille, son explication au projecteur. Le tirage ordinaire ne le
 * permet pas, et attendre qu'elle tombe est hors de question sur trois mille.
 *
 * Le bot est en place d'emblée, comme pour un duel ordinaire contre lui : il
 * n'y a personne à attendre.
 */
export async function createDuelSurQuestions(
  hostUsername: string,
  questionIds: string[],
  timerSeconds = DUEL_TIMER_SECONDS,
): Promise<{ id: string }> {
  if (questionIds.length === 0) throw new Error("Aucune question à jouer.");
  const db = getDuelDb();
  const code = await uniqueCode(db);
  const session = await db
    .insert(duelSession)
    .values({
      code,
      hostUsername,
      questionIds,
      mode: "qcm",
      timerSeconds,
      theme: null,
      guestUsername: DUEL_BOT_USERNAME,
      guestReady: true,
      guestAvatar: BOT_AVATAR,
      // Réservé au debug : à tenir hors de l'historique et des statistiques.
      debug: true,
    })
    .returning()
    .get();
  return { id: session.id };
}

/**
 * Fabrique un duel déjà joué, réponses comprises, et le rend terminé.
 *
 * Réservé au mode debug (voir app/debug/actions.ts) : c'est le seul moyen de
 * regarder un reveal complet — l'enchaînement des stickers, les points qui
 * s'additionnent, l'écran de fin — sans jouer cinq questions à chaque essai.
 *
 * Rien n'est simulé en aval : la partie s'écrit dans les mêmes tables qu'une
 * vraie, se relit par le même code, et se score par le même barème. Un reveal
 * ouvert d'ici est donc exactement celui que les joueurs verront.
 */
export async function creerDuelTermine(
  hostUsername: string,
  reglages: { questionId: string; moi: DebugReponse; lui: DebugReponse; memeErreur?: boolean }[],
  timerSeconds = DUEL_TIMER_SECONDS,
): Promise<{ id: string }> {
  if (reglages.length === 0) throw new Error("Aucune question à jouer.");
  const db = getDuelDb();
  const code = await uniqueCode(db);
  const questions = await getQuestionsByIds(reglages.map((r) => r.questionId));
  const session = await db
    .insert(duelSession)
    .values({
      code,
      hostUsername,
      questionIds: reglages.map((r) => r.questionId),
      mode: "qcm",
      timerSeconds,
      theme: null,
      guestUsername: DUEL_BOT_USERNAME,
      guestReady: true,
      guestAvatar: BOT_AVATAR,
      hostReady: true,
      status: "finished" as const,
      // Fabriqué, pas joué : voir la colonne dans lib/db/schema.ts.
      debug: true,
      currentIndex: reglages.length - 1,
      questionStartedAt: nextWholeSecond(),
    })
    .returning()
    .get();

  for (const { questionId, moi, lui, memeErreur = true } of reglages) {
    const question = questions.get(questionId);
    // Les mauvaises réponses, dans l'ordre : quand les deux se trompent
    // chacun de son côté, le bot prend la deuxième. Le réglage arrivait
    // jusqu'ici et s'y perdait — les deux recevaient toujours la même, et le
    // projecteur ne pouvait jamais raconter deux erreurs différentes.
    const mauvaises = (question?.choices ?? []).filter((c) => c !== question?.answer);
    for (const [username, r] of [
      [hostUsername, moi],
      [DUEL_BOT_USERNAME, lui],
    ] as const) {
      // Sans réponse : aucune ligne du tout, comme quand le chrono se ferme
      // sur un joueur qui n'a rien cliqué. Une ligne « fausse » à la place
      // ferait mentir la saignée du barème.
      if (r.ms === null) continue;
      const faux = (username === DUEL_BOT_USERNAME && !memeErreur ? mauvaises[1] : mauvaises[0]) ?? mauvaises[0] ?? "";
      await db
        .insert(duelAnswer)
        .values({
          duelSessionId: session.id,
          username,
          questionId,
          correct: r.juste,
          choice: r.juste ? (question?.answer ?? "") : faux,
          confidence: r.confiance,
          answeredAtMs: Math.min(r.ms, timerSeconds * 1000),
        })
        .run();
    }
  }
  return { id: session.id };
}

export type DebugReponse = { juste: boolean; confiance: Confidence; ms: number | null };

