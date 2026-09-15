import { and, desc, eq, isNull, like, ne, notLike, or } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { duelAnswer, duelSession } from "@/lib/db/schema";
import { DEMO_USERNAME_PREFIX, isDemoUsername } from "@/lib/auth/demo";
import { BOT_AVATAR, isAvatarId } from "@/lib/duel/avatars";
import { getDuelDb } from "@/lib/duel/db";
import { DUEL_BOT_USERNAME, playBotTurn } from "@/lib/duel/bot";
import { codeUnique } from "@/lib/duel/code";
import { DUEL_LECTURE_MS } from "@/lib/duel/lecture";
import { pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { getQuestionsByIds, pickDuelQuestions } from "@/lib/duel/question-pool";
import {
  type DuelPlayerSummary,
  type DuelPointsBreakdown,
  type DuelSummaryPayload,
  questionTimerSeconds,
  scoreDuel,
  tempsDeReponse,
  toPayload,
} from "@/lib/duel/scoring";
import type { Confidence } from "@/lib/quiz/confidence";
import { answerMatches } from "@/lib/quiz/match";
import type { SessionQuestion } from "@/lib/quiz/queries";

export const DUEL_TIMER_SECONDS = 15;

/**
 * How long past the clock a player may still be rating their own certainty
 * before the duel gives up waiting and moves on without it.
 *
 * Rating is off the clock on purpose, so there is no deadline to speak of —
 * this only stops a player who closed their laptop mid-question from freezing
 * the duel for the other one, who has no way out but abandoning it.
 */
export const DUEL_STAKE_GRACE_SECONDS = 45;

/**
 * Trois, deux, un.
 *
 * Le départ est daté *en avance* : questionStartedAt est posé quelques
 * secondes dans le futur, si bien que le temps écoulé de la première question
 * est négatif pendant le décompte, et vaut exactement zéro quand il s'achève.
 * Les deux écrans comptent donc ensemble, et le chrono ne perd rien.
 */
export const DUEL_COUNTDOWN_SECONDS = 3;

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
  const { count = 10, timerSeconds = DUEL_TIMER_SECONDS, theme = null, againstBot = false } = options;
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
  reglages: { questionId: string; moi: DebugReponse; lui: DebugReponse }[],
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
      currentIndex: reglages.length - 1,
      questionStartedAt: new Date(),
    })
    .returning()
    .get();

  for (const { questionId, moi, lui } of reglages) {
    const question = questions.get(questionId);
    for (const [username, r] of [
      [hostUsername, moi],
      [DUEL_BOT_USERNAME, lui],
    ] as const) {
      // Sans réponse : aucune ligne du tout, comme quand le chrono se ferme
      // sur un joueur qui n'a rien cliqué. Une ligne « fausse » à la place
      // ferait mentir la saignée du barème.
      if (r.ms === null) continue;
      const faux = (question?.choices ?? []).find((c) => c !== question?.answer) ?? "";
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

export type JoinDuelResult = { id: string } | { error: "not_found" | "full" };

export async function joinDuel(code: string, guestUsername: string): Promise<JoinDuelResult> {
  const db = getDuelDb();
  // matchId IS NULL : une manche de Playoffs porte elle aussi un code de
  // session, et sans ce filtre le taper ici sortait le joueur de son match
  // pour l'amener sur /duel/[id], la manche détachée du reste. Il n'existe
  // pas de *duel* portant ce code — d'où not_found plutôt qu'une erreur
  // dédiée. Le code à partager pour un Playoffs est celui du match.
  const session = await db
    .select()
    .from(duelSession)
    .where(and(eq(duelSession.code, code.trim().toUpperCase()), isNull(duelSession.matchId)))
    .get();
  if (!session) return { error: "not_found" };
  // Déjà dedans — l'hôte comme l'invité : on rend sa salle, quel que soit
  // l'état de la partie. Rafraîchir sa page au milieu d'un duel ne doit pas
  // fermer la porte.
  if (session.hostUsername === guestUsername || session.guestUsername === guestUsername) {
    return { id: session.id };
  }
  if (session.guestUsername) return { error: "full" };
  // La place libre ne se prend que sur un duel qui attend encore. Sans cette
  // garde, un code partagé faisait entrer dans une salle morte — abandonnée
  // ou déjà jouée — que le raccourci sans code, lui, excluait depuis toujours.
  if (session.status !== "waiting") return { error: "not_found" };
  await db.update(duelSession).set({ guestUsername }).where(eq(duelSession.id, session.id)).run();
  return { id: session.id };
}

/**
 * Joins the most recent duel still waiting for a second player, without a
 * code.
 *
 * A convenience while the duel is being tried out: with two accounts on this
 * instance there is never any doubt which duel is meant. It picks a session
 * that is either free and hosted by someone else, or one this player had
 * already joined — so clicking it never lands you in your own duel as your
 * own opponent. Worth scoping or removing if the app ever has more players.
 *
 * Scoped to the joiner's own pool (demo vs. real accounts) — without this, a
 * demo tester using "join without a code" could land inside a real
 * pierre/tony duel, and vice versa. Explicit-code joins (joinDuel) don't
 * need this: a code is only ever shared within the pool it came from.
 */
export async function joinLatestDuel(guestUsername: string): Promise<JoinDuelResult> {
  const db = getDuelDb();
  const demo = isDemoUsername(guestUsername);
  const pattern = `${DEMO_USERNAME_PREFIX}%`;
  const session = await db
    .select()
    .from(duelSession)
    .where(
      and(
        eq(duelSession.status, "waiting"),
        // Même raison que dans joinDuel : la manche 1 d'un Playoffs attend
        // elle aussi un invité, et serait sinon le « dernier duel en
        // attente » que ce raccourci propose.
        isNull(duelSession.matchId),
        demo ? like(duelSession.hostUsername, pattern) : notLike(duelSession.hostUsername, pattern),
        or(
          and(isNull(duelSession.guestUsername), ne(duelSession.hostUsername, guestUsername)),
          eq(duelSession.guestUsername, guestUsername),
        ),
      ),
    )
    .orderBy(desc(duelSession.createdAt))
    .get();
  if (!session) return { error: "not_found" };
  if (!session.guestUsername) {
    await db.update(duelSession).set({ guestUsername }).where(eq(duelSession.id, session.id)).run();
  }
  return { id: session.id };
}

/**
 * The duel row, but only for someone actually playing in it.
 *
 * Every mutation below is reachable as a server action — a plain POST
 * carrying a duel id, and that id is on screen for anyone in the room. Being
 * signed in was the only check, so any account could abandon a duel it was
 * not in, run another pair's reveal on, or file answers alongside them.
 * Returns the row so callers don't have to fetch it a second time.
 */
async function duelForParticipant(db: DrizzleDb, duelId: string, username: string) {
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return null;
  if (session.hostUsername !== username && session.guestUsername !== username) return null;
  return session;
}

export async function setDuelReady(duelId: string, username: string) {
  const db = getDuelDb();
  // The guard is also what keeps the flag honest: `isHost` being false used
  // to mean "guest" by default, so a stranger's call marked the guest ready.
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "waiting") return;
  const isHost = session.hostUsername === username;

  // Write only our own ready flag, never re-derive and rewrite the
  // opponent's — both players can click "ready" at nearly the same moment,
  // and reading-then-writing both fields would let whichever call commits
  // last silently revert the other player's flag back to its stale value.
  await db
    .update(duelSession)
    .set(isHost ? { hostReady: true } : { guestReady: true })
    .where(eq(duelSession.id, duelId))
    .run();

  const updated = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (updated?.hostReady && updated.guestReady && updated.guestUsername) {
    // currentIndex-style guard, on status this time — if both calls somehow
    // reach here at once, only the first commits the transition.
    await db
      .update(duelSession)
      .set({
        status: "playing" as const,
        // Le décompte, puis le temps de lecture de l'énoncé : le chrono de la
        // première question ne part qu'au bout des deux.
        questionStartedAt: new Date(Date.now() + DUEL_COUNTDOWN_SECONDS * 1000 + DUEL_LECTURE_MS),
      })
      .where(and(eq(duelSession.id, duelId), eq(duelSession.status, "waiting")))
      .run();
  }
}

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
/**
 * Retient le temps annoncé par le navigateur, borné par ce que le serveur a vu.
 *
 * Le chronométrage était entièrement côté serveur : chaque joueur payait alors
 * sa latence réseau sur son temps de réponse, et deux joueurs mal connectés à
 * parts inégales ne jouaient pas la même partie. Le navigateur, lui, date le
 * clic à l'instant du clic.
 *
 * On lui fait donc confiance, mais pas les yeux fermés : le temps retenu ne
 * peut pas être postérieur à l'instant où le serveur a reçu l'appel — une
 * requête ne voyage pas dans le temps — ni négatif. Ce qui reste possible,
 * c'est qu'un appel fabriqué à la main annonce zéro : le compromis est assumé,
 * et il ne porte que sur le chronomètre. La justesse de la réponse, elle,
 * reste jugée ici (voir `correct` plus bas) et ne se déclare pas.
 */
function tempsRetenu(annonceMs: number | undefined, serveurMs: number): number {
  if (annonceMs === undefined || !Number.isFinite(annonceMs)) return Math.max(0, serveurMs);
  return Math.max(0, Math.min(Math.round(annonceMs), serveurMs));
}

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
  const limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;
  // Negative during the pre-question countdown, when questionStartedAt is
  // deliberately in the future — floored below rather than rejected, since a
  // pick made on the "3, 2, 1" is just a very fast one.
  const elapsedMs = Date.now() - session.questionStartedAt.getTime();
  if (elapsedMs > limitMs) return;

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
 * Le moment présent, arrondi à la seconde supérieure.
 *
 * Drizzle stocke ces colonnes en secondes (`mode: "timestamp"`) : la fraction
 * est perdue à l'écriture, et perdue vers le bas — un `new Date()` écrit tel
 * quel se relit jusqu'à 999 ms dans le passé. Le départ d'une question s'en
 * trouvait antidaté d'autant, et sa fenêtre se refermait d'autant plus tôt :
 * les questions après la première duraient jusqu'à une seconde de moins que
 * le chrono réglé, soit près de 7 % sur un chrono de 15 s.
 *
 * Écrire une seconde déjà entière rend la troncature sans effet : la valeur
 * relue est exactement celle écrite. L'encodage de la colonne ne change pas,
 * donc rien à migrer et rien à coordonner avec Hyphe, qui lit la même table.
 */
function nextWholeSecond(atMs: number = Date.now()): Date {
  return new Date(Math.ceil(atMs / 1000) * 1000);
}

export async function startDuelReveal(duelId: string, username: string) {
  const db = getDuelDb();
  if (!(await duelForParticipant(db, duelId, username))) return;
  await db
    .update(duelSession)
    .set({ revealStartedAt: nextWholeSecond() })
    .where(and(eq(duelSession.id, duelId), isNull(duelSession.revealStartedAt)))
    .run();
}

export type RevealVote = "suite" | "recap";

/**
 * Ce qu'un joueur demande pour la suite du projecteur.
 *
 * Deux gestes, deux règles, parce qu'ils n'engagent pas la même chose.
 *
 * **Passer à la question suivante** appartient à celui qui a créé la partie.
 * Quelqu'un doit donner le rythme d'une séance qu'on regarde à deux, et
 * demander l'accord des deux à chaque carte transformait un projecteur en
 * négociation. C'est l'hôte, parce que c'est lui qui a lancé la partie.
 *
 * **Filer au récapitulatif** reste une décision commune : elle escamote ce que
 * l'autre n'a peut-être pas fini de lire, et ne se rattrape pas.
 *
 * Le vote se résout sans attendre le prochain sondage : contre le bot, la
 * partie n'attend personne, et la fenêtre d'attente n'apparaît pas.
 */
export async function voteDuelReveal(duelId: string, username: string, vote: RevealVote) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "finished") return;

  if (vote === "suite") {
    if (session.hostUsername !== username) return;
    await db
      .update(duelSession)
      .set({
        revealIndex: Math.min(session.revealIndex + 1, session.questionIds.length),
        revealStartedAt: nextWholeSecond(),
        hostRevealVote: null,
        guestRevealVote: null,
      })
      .where(and(eq(duelSession.id, duelId), eq(duelSession.revealIndex, session.revealIndex)))
      .run();
    return;
  }

  const mien = session.hostUsername === username ? "hostRevealVote" : "guestRevealVote";
  await db
    .update(duelSession)
    .set({ [mien]: vote })
    .where(and(eq(duelSession.id, duelId), eq(duelSession.revealIndex, session.revealIndex)))
    .run();
  const relu = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (relu) await resoudreVoteReveal(db, relu);
}

/**
 * File au récapitulatif quand les deux joueurs le demandent.
 *
 * Le bot n'a pas d'avis : il suit celui d'en face. La garde sur revealIndex
 * fait que deux appels simultanés ne sautent qu'une fois.
 */
async function resoudreVoteReveal(
  db: DrizzleDb,
  session: typeof duelSession.$inferSelect,
): Promise<void> {
  if (session.status !== "finished") return;
  const hote = session.hostRevealVote;
  const invite = session.guestUsername === DUEL_BOT_USERNAME ? (hote ?? null) : session.guestRevealVote;
  if (hote !== "recap" || invite !== "recap") return;

  await db
    .update(duelSession)
    .set({
      revealIndex: session.questionIds.length,
      revealStartedAt: nextWholeSecond(),
      hostRevealVote: null,
      guestRevealVote: null,
    })
    .where(and(eq(duelSession.id, session.id), eq(duelSession.revealIndex, session.revealIndex)))
    .run();
}

/**
 * Jumps the current question's reveal straight to its end, for both players.
 *
 * Done by backdating the shared start rather than by a per-client flag: the
 * beats are all derived from that one timestamp, so moving it is the only
 * thing needed, and skipping stays as synchronised as playing.
 *
 * C'est aussi ce qui oblige à borner : le départ est partagé, donc un nombre
 * fabriqué ne dérègle pas l'écran de qui l'envoie, mais celui d'en face. Un
 * saut négatif postait le départ dans le futur et figeait le projecteur chez
 * l'autre — à côté de `voteDuelReveal`, où le rythme est réservé à l'hôte
 * précisément pour que personne ne l'impose, la porte était grande ouverte.
 */
/** Au-delà, ce n'est plus un saut de temps mais une date arbitraire : le projecteur d'une question dure moins d'une minute. */
export const SAUT_REVEAL_MAX_MS = 10 * 60_000;

export async function skipDuelRevealBeats(duelId: string, username: string, totalBeatMs: number) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  // Il n'y a de temps à sauter que pendant le projecteur, qui n'existe qu'une
  // fois la partie finie.
  if (!session || session.status !== "finished") return;
  if (!Number.isFinite(totalBeatMs)) return;
  const saut = Math.min(Math.max(0, Math.round(totalBeatMs)), SAUT_REVEAL_MAX_MS);
  await db
    .update(duelSession)
    .set({ revealStartedAt: new Date(Date.now() - saut) })
    .where(eq(duelSession.id, duelId))
    .run();
}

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

/**
 * Choisit sa figure pour ce duel.
 *
 * Modifiable tant que la partie n'a pas commencé : le salon est fait pour ça,
 * et une fois les questions lancées, changer d'apparence en cours de route
 * brouillerait la lecture du projecteur, qui identifie les deux joueurs par
 * leur couleur et leur figure.
 *
 * L'identifiant est validé contre la liste : la valeur vient d'un appel que
 * n'importe qui peut fabriquer, et rien d'autre que ces dix figures n'a de
 * rendu prévu à l'écran.
 */
export async function setDuelAvatar(duelId: string, username: string, avatarId: string) {
  if (!isAvatarId(avatarId)) return;
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session || session.status !== "waiting") return;
  await db
    .update(duelSession)
    .set(session.hostUsername === username ? { hostAvatar: avatarId } : { guestAvatar: avatarId })
    .where(eq(duelSession.id, duelId))
    .run();
}

/**
 * Arbitre puis lit — ce que faisait l'ancienne fonction unique, et ce que la
 * route de sondage veut toujours. Conservée pour que les appelants n'aient
 * pas à connaître la séparation.
 */
export async function getDuelState(
  duelId: string,
  viewerUsername: string,
  options: { avecResultats?: boolean } = {},
): Promise<DuelState | null> {
  await refereeDuel(duelId, viewerUsername);
  return readDuelState(duelId, viewerUsername, options);
}

/**
 * Quitte le duel, et le ferme pour les deux.
 *
 * Seulement tant qu'il se joue. Le projecteur et le récapitulatif se lisent
 * sur un duel « finished » : le passer à « abandoned » les rendait
 * inaccessibles aux deux joueurs, et sans retour possible. Le bouton n'est pas
 * à l'écran à ce moment-là — mais une action serveur est une adresse comme une
 * autre, et c'est le raisonnement que ce fichier tient partout ailleurs.
 */
export async function abandonDuel(duelId: string, username: string) {
  const db = getDuelDb();
  const session = await duelForParticipant(db, duelId, username);
  if (!session) return;
  if (session.status !== "waiting" && session.status !== "playing") return;
  await db.update(duelSession).set({ status: "abandoned" as const }).where(eq(duelSession.id, duelId)).run();
}

export interface DuelResultRow {
  question: SessionQuestion;
  hostCorrect: boolean | null;
  guestCorrect: boolean | null;
  hostMs: number | null;
  guestMs: number | null;
  hostPoints: number;
  guestPoints: number;
  /** How those points were arrived at — null when the answer was wrong or absent, since nothing was scored. */
  hostBreakdown: DuelPointsBreakdown | null;
  guestBreakdown: DuelPointsBreakdown | null;
  /** What each player claimed about their own answer — shown first during the reveal, before the question is even re-read. */
  hostConfidence: Confidence | null;
  guestConfidence: Confidence | null;
  /** What each player actually said. Null for answers recorded before the column existed, and for a question left unanswered. */
  hostChoice: string | null;
  guestChoice: string | null;
}

/**
 * La question telle que le navigateur a le droit de la voir pendant qu'on y
 * répond : tout sauf ce qui la résout.
 *
 * L'état envoyait la question entière, `answer` comprise. Ouvrir les outils de
 * développement suffisait donc à lire la bonne réponse avant de répondre. La
 * notation était déjà côté serveur, mais l'information, elle, circulait — et
 * un client empaqueté pour Steam est entièrement inspectable, ce qui rend le
 * problème structurel plutôt que théorique.
 *
 * La réponse, les formulations acceptées et l'explication n'arrivent qu'au
 * reveal, par DuelResultRow, une fois qu'elles ne décident plus rien.
 */
export type PlayableQuestion = Omit<
  SessionQuestion,
  "answer" | "acceptedAnswers" | "explanation" | "mnemonic" | "choiceNotes"
>;

/**
 * Ne garde que ce qui se joue.
 *
 * Recopié champ par champ plutôt que déstructuré : ajouter demain une colonne
 * qui résout la question — un indice, une réponse alternative — la ferait
 * passer toute seule par une déstructuration, et sans bruit.
 *
 * Le moyen mnémotechnique et les notes par proposition partaient malgré tout :
 * une astuce pour retenir « Le lac Tchad » le nomme, et une note qui explique
 * pourquoi une proposition est fausse désigne les autres. Ils n'arrivent
 * qu'au projecteur, avec la réponse.
 */
export function withoutSolution(q: SessionQuestion): PlayableQuestion {
  return {
    id: q.id,
    mode: q.mode,
    question: q.question,
    choices: q.choices,
    image: q.image,
    documentId: q.documentId,
    documentTitle: q.documentTitle,
    documentSlug: q.documentSlug,
  };
}

export interface DuelState {
  code: string;
  hostUsername: string;
  guestUsername: string | null;
  /** Identifiants de lib/duel/avatars.ts, null tant que le joueur n'a pas choisi (ou pour un duel antérieur aux figures). */
  hostAvatar: string | null;
  guestAvatar: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  theme: string | null;
  hostReady: boolean;
  guestReady: boolean;
  currentIndex: number;
  totalQuestions: number;
  question: PlayableQuestion | null;
  questionStartedAtMs: number | null;
  /** This question's own clock, stretched for its length — see questionTimerSeconds. */
  timerSeconds: number;
  myAnswered: boolean;
  /** Certainty rated — which is what commits the answer, so answered-but-unrated is a state of its own. */
  myStaked: boolean;
  /** Mes propres horodatages, tels que le serveur les a retenus — voir le chrono du mode debug. */
  myAnsweredAtMs: number | null;
  myStakedAtMs: number | null;
  opponentAnswered: boolean;
  opponentStaked: boolean;
  /** Question the shared reveal is showing, once the duel is finished. */
  revealIndex: number;
  /** Ce que chacun a demandé pour la suite du projecteur — null tant qu'il ne s'est pas prononcé. */
  myRevealVote: RevealVote | null;
  opponentRevealVote: RevealVote | null;
  /**
   * How long that question's reveal has been running, measured on the server.
   *
   * Deliberately an elapsed duration and not a timestamp: the two players are
   * on different machines whose clocks need not agree, and comparing a server
   * timestamp against a local Date.now() would offset the beats by whatever
   * that disagreement is. Each client anchors this against its own clock on
   * arrival and interpolates from there.
   */
  revealElapsedMs: number | null;
  /**
   * Null while the duel is being played — neither the score nor whether an
   * answer was right reaches the client before the end. It is all held back
   * and revealed in one go, afterwards.
   */
  summary: { host: DuelSummaryPayload; guest: DuelSummaryPayload } | null;
  results: DuelResultRow[] | null;
}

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
  timeUp: boolean,
): boolean {
  if (!username) return true;
  const answer = answers.find((a) => a.username === username);
  // Never answered: only the clock can close their turn.
  if (!answer) return timeUp;
  // Answered: the turn isn't over until they've said how sure they were.
  return answer.confidence !== null;
}

/**
 * Is the current question over for both players?
 *
 * Rating one's own certainty happens after the answer and off the clock — the
 * point of the rating is to commit to a claim before knowing the outcome, and
 * making it race the timer turns it into whatever can be clicked fastest. A
 * player who answered on the buzzer therefore still owes a rating, and the
 * question waits for it.
 */
function questionComplete(
  session: { hostUsername: string; guestUsername: string | null },
  answers: { username: string; confidence: string | null }[],
  elapsedMs: number,
  limitMs: number,
): boolean {
  if (elapsedMs >= limitMs + DUEL_STAKE_GRACE_SECONDS * 1000) return true;
  const timeUp = elapsedMs >= limitMs;
  return turnDone(session.hostUsername, answers, timeUp) && turnDone(session.guestUsername, answers, timeUp);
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
              { currentIndex: nextIndex, questionStartedAt: nextWholeSecond(Date.now() + DUEL_LECTURE_MS) },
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

/**
 * Lit l'état d'un duel pour un joueur. N'écrit rien, jamais.
 *
 * Un test le vérifie plutôt que de s'en remettre à la relecture : appelée
 * cent fois sur une question réglée, elle ne doit pas faire tourner le duel
 * d'un cran.
 */
export async function readDuelState(
  duelId: string,
  viewerUsername: string,
  options: { avecResultats?: boolean } = {},
): Promise<DuelState | null> {
  const db = getDuelDb();
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return null;

  const question: SessionQuestion | null =
    session.status === "playing"
      ? ((await getQuestionsByIds([session.questionIds[session.currentIndex]])).get(
          session.questionIds[session.currentIndex],
        ) ?? null)
      : null;
  const limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;

  const allAnswers = await db.select().from(duelAnswer).where(eq(duelAnswer.duelSessionId, duelId)).all();
  const isHost = session.hostUsername === viewerUsername;

  let myAnswered = false;
  let myStaked = false;
  let myAnsweredAtMs: number | null = null;
  let myStakedAtMs: number | null = null;
  let opponentAnswered = false;
  let opponentStaked = false;
  let results: DuelResultRow[] | null = null;
  let scored: { host: DuelPlayerSummary; guest: DuelPlayerSummary } | null = null;

  if (session.status === "playing") {
    const currentAnswers = allAnswers.filter((a) => a.questionId === session!.questionIds[session!.currentIndex]);
    const mine = currentAnswers.find((a) => a.username === viewerUsername);
    const theirs = currentAnswers.find((a) => a.username !== viewerUsername);
    myAnswered = !!mine;
    myStaked = mine?.confidence != null;
    // Mes propres horodatages, tels que le serveur les a retenus. Ce n'est pas
    // une fuite : savoir en combien de temps j'ai répondu ne dit rien de la
    // bonne réponse. Ils servent au chrono du mode debug, qui compare ce que
    // le navigateur a vu à ce que le serveur a écrit.
    myAnsweredAtMs = mine?.answeredAtMs ?? null;
    myStakedAtMs = mine?.stakedAtMs ?? null;
    opponentAnswered = !!theirs;
    opponentStaked = theirs?.confidence != null;
  } else if (session.status === "finished" && options.avecResultats) {
    /*
     * Une seule fois, et sur demande.
     *
     * Ce bloc recompose tout le duel : les dix questions avec leur réponse et
     * leur explication, le barème de chaque joueur, le détail de chaque
     * question. Mesuré sur une partie de cinq questions, il pèse 6,5 Ko des
     * 7,1 Ko de l'état — 91 %.
     *
     * Il partait à CHAQUE sondage, une fois par seconde et par joueur,
     * pendant tout le projecteur. Or il ne change plus : la partie est finie.
     * Sur dix questions et deux minutes et demie de projecteur, cela faisait
     * près de deux mégaoctets par joueur, dont 99 % d'octets identiques — et
     * autant de passages dans scoreDuel.
     *
     * Le sondage demande donc l'état léger ; la salle réclame les résultats
     * au moment où la partie se termine, et les garde.
     */
    const byId = await getQuestionsByIds(session.questionIds);
    const limitFor = (qid: string) => questionTimerSeconds(byId.get(qid) ?? null, session!.timerSeconds) * 1000;
    scored = scoreDuel(session.questionIds, session.hostUsername, session.guestUsername, allAnswers, limitFor);

    results = session.questionIds.map((qid) => {
      const hostAnswer = allAnswers.find((a) => a.username === session!.hostUsername && a.questionId === qid);
      const guestAnswer = session!.guestUsername
        ? allAnswers.find((a) => a.username === session!.guestUsername && a.questionId === qid)
        : undefined;
      return {
        question: byId.get(qid)!,
        hostCorrect: hostAnswer?.correct ?? null,
        guestCorrect: guestAnswer?.correct ?? null,
        // Le temps du tour — l'engagement, pas le premier clic. Voir
        // tempsDeReponse dans lib/duel/scoring.ts.
        hostMs: hostAnswer ? tempsDeReponse(hostAnswer) : null,
        guestMs: guestAnswer ? tempsDeReponse(guestAnswer) : null,
        hostPoints: scored!.host.perQuestion.get(qid)?.points ?? 0,
        guestPoints: scored!.guest.perQuestion.get(qid)?.points ?? 0,
        hostBreakdown: scored!.host.perQuestion.get(qid) ?? null,
        guestBreakdown: scored!.guest.perQuestion.get(qid) ?? null,
        hostConfidence: hostAnswer?.confidence ?? null,
        guestConfidence: guestAnswer?.confidence ?? null,
        hostChoice: hostAnswer?.choice ?? null,
        guestChoice: guestAnswer?.choice ?? null,
      };
    });
  }

  return {
    code: session.code,
    hostUsername: session.hostUsername,
    guestUsername: session.guestUsername,
    hostAvatar: session.hostAvatar,
    guestAvatar: session.guestAvatar,
    status: session.status,
    mode: session.mode,
    theme: session.theme,
    hostReady: session.hostReady,
    guestReady: session.guestReady,
    currentIndex: session.currentIndex,
    totalQuestions: session.questionIds.length,
    // Amputée de sa solution : voir PlayableQuestion.
    question: question ? withoutSolution(question) : null,
    questionStartedAtMs: session.questionStartedAt?.getTime() ?? null,
    timerSeconds: Math.round(limitMs / 1000),
    myAnswered,
    myStaked,
    myAnsweredAtMs,
    myStakedAtMs,
    opponentAnswered,
    opponentStaked,
    revealIndex: session.revealIndex,
    revealElapsedMs: session.revealStartedAt ? Date.now() - session.revealStartedAt.getTime() : null,
    myRevealVote: (isHost ? session.hostRevealVote : session.guestRevealVote) ?? null,
    // Le bot suit toujours : l'annoncer en attente ferait apparaître une
    // fenêtre pour une décision qui est déjà prise.
    opponentRevealVote:
      session.guestUsername === DUEL_BOT_USERNAME
        ? ((isHost ? session.hostRevealVote : session.guestRevealVote) ?? null)
        : ((isHost ? session.guestRevealVote : session.hostRevealVote) ?? null),
    summary: scored ? { host: toPayload(scored.host), guest: toPayload(scored.guest) } : null,
    results,
  };
}
