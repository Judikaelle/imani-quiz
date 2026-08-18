import { and, desc, eq, inArray, isNull, like, ne, notLike, or } from "drizzle-orm";
import { getDb, type DrizzleDb } from "@/lib/db/client";
import { document, duelAnswer, duelSession, quizQuestion } from "@/lib/db/schema";
import { DEMO_QUESTIONS, pickDemoQuestionIds } from "@/lib/duel/demo-questions";
import { DEMO_USERNAME_PREFIX, isDemoUsername } from "@/lib/auth/demo";
import { type Confidence, CONFIDENCE_MULTIPLIER, CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { collectQuestionsWithTypes, matchesTheme, shuffled, type SessionQuestion } from "@/lib/quiz/queries";

// Duels only ever live in one arbiter database, regardless of who's host or
// guest — Tricky Quiz has a single Turso connection (see lib/db/client.ts),
// pointed at the same database Hyphe's own getDuelDb() already hardcoded to
// Pierre's account before this feature was extracted here.
function getDuelDb(): DrizzleDb {
  return getDb();
}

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

/**
 * Reading speed used to stretch the clock on long questions, in characters
 * per second — a comfortable scan, not a maximum reading speed.
 */
const READ_CHARS_PER_SECOND = 15;
/**
 * Characters the base timer is assumed to already cover. Below this a
 * question keeps exactly the session's timer, so short questions are no
 * easier or harder than they were.
 */
const FREE_CHARS = 90;
/** An illustration has to be looked at, not just read. */
const IMAGE_SECONDS = 3;
/** However long a question is, it can't take more than this much of the base. */
const MAX_TIMER_FACTOR = 2.5;

/**
 * How long a question stays open, in seconds.
 *
 * A one-line question with four one-word choices and a three-line question
 * with four clause-long choices are not the same amount of reading, and a
 * single fixed timer turns the second into a speed-reading test rather than
 * a knowledge one. Reading time is therefore *added* to the session's timer
 * rather than replacing it: short questions are left exactly as they were,
 * only long ones get more room.
 */
export function questionTimerSeconds(question: SessionQuestion | null, baseSeconds: number): number {
  if (!question) return baseSeconds;
  const chars = question.question.length + (question.choices ?? []).reduce((n, c) => n + c.length, 0);
  const reading = Math.max(0, Math.ceil((chars - FREE_CHARS) / READ_CHARS_PER_SECOND));
  const extra = reading + (question.image ? IMAGE_SECONDS : 0);
  return Math.min(baseSeconds + extra, Math.round(baseSeconds * MAX_TIMER_FACTOR));
}

/** A correct answer is worth this much before speed and combo are applied. */
export const DUEL_POINTS_BASE = 10;
/** Added on top, in proportion to the time left on the clock. */
export const DUEL_POINTS_SPEED_MAX = 10;
/** Each extra answer in a run adds this much multiplier… */
export const DUEL_COMBO_STEP = 0.25;
/** …up to this ceiling, so a single long run can't decide the whole duel. */
export const DUEL_COMBO_MAX = 2;

/**
 * Misses in a row before the run is gone for good.
 *
 * One wrong answer knocks the run down a step rather than wiping it: a single
 * slip in a good streak is a slip, not a collapse, and resetting to zero made
 * the second half of a duel feel unrecoverable. Two in a row is a different
 * story, and ends it.
 */
export const DUEL_COMBO_MISSES_TO_BREAK = 2;

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L — read aloud without ambiguity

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
async function playBotTurn(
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

  // Réponse et certitude d'un seul tenant : le bot n'a pas de raison de
  // passer par les deux temps que l'interface impose à un humain.
  await db
    .insert(duelAnswer)
    .values({
      duelSessionId: session.id,
      username: DUEL_BOT_USERNAME,
      questionId: question.id,
      correct: plan.correct,
      choice,
      answeredAtMs: plan.answeredAtMs,
      confidence: plan.confidence,
    })
    .onConflictDoNothing()
    .run();
}

/**
 * Points for one correct answer: a fixed base, a speed bonus proportional to
 * the time left, the whole multiplied by the current run.
 *
 * `combo` is the length of the run *including* this answer, so the first
 * correct answer is a plain 1× — the bonus rewards keeping a run alive, not
 * merely being right once.
 */
export interface DuelPointsBreakdown {
  /** Flat value of a correct answer. */
  base: number;
  /** Added for the time left on the clock. */
  speed: number;
  /** Share of the clock still unspent, 0–1 — what `speed` is proportional to. */
  speedFraction: number;
  /** Time taken, for display alongside the fraction it produced. */
  answeredAtMs: number;
  /** That question's own clock, which the fraction is measured against. */
  limitMs: number;
  /** Length of the run this answer belongs to, itself included. */
  combo: number;
  comboMultiplier: number;
  confidence: Confidence | null;
  confidenceMultiplier: number;
  points: number;
}

export function questionPoints(
  answeredAtMs: number,
  limitMs: number,
  combo: number,
  confidence: Confidence | null,
): DuelPointsBreakdown {
  const speedFraction = limitMs > 0 ? Math.min(1, Math.max(0, 1 - answeredAtMs / limitMs)) : 0;
  const speed = Math.round(DUEL_POINTS_SPEED_MAX * speedFraction);
  const comboMultiplier = Math.min(1 + DUEL_COMBO_STEP * (combo - 1), DUEL_COMBO_MAX);
  const confidenceMultiplier = confidence ? CONFIDENCE_MULTIPLIER[confidence] : 1;
  return {
    base: DUEL_POINTS_BASE,
    speed,
    speedFraction,
    answeredAtMs,
    limitMs,
    combo,
    comboMultiplier,
    confidence,
    confidenceMultiplier,
    points: Math.round((DUEL_POINTS_BASE + speed) * comboMultiplier * confidenceMultiplier),
  };
}

export interface DuelPlayerSummary {
  points: number;
  correct: number;
  answered: number;
  bestCombo: number;
  /** Mean response time over the questions actually answered — null if none were. */
  averageMs: number | null;
  /** Questions this player answered before the other (regardless of who was right). */
  fastest: number;
  /** How each question's points were arrived at, keyed by question id — drives the reveal's scoring panel. */
  perQuestion: Map<string, DuelPointsBreakdown>;
}

interface ScorableAnswer {
  username: string;
  questionId: string;
  correct: boolean;
  answeredAtMs: number;
  confidence: Confidence | null;
}

function emptySummary(): DuelPlayerSummary {
  return { points: 0, correct: 0, answered: 0, bestCombo: 0, averageMs: null, fastest: 0, perQuestion: new Map() };
}

/**
 * Walks the questions in their fixed order — a run only means anything in
 * sequence, so this can't be done with a filter over the answer rows.
 */
function scorePlayer(
  questionIds: string[],
  answers: ScorableAnswer[],
  limitMsFor: (questionId: string) => number,
): DuelPlayerSummary {
  const byQuestion = new Map(answers.map((a) => [a.questionId, a]));
  const summary = emptySummary();
  const times: number[] = [];
  let run = 0;
  let misses = 0;

  for (const qid of questionIds) {
    const answer = byQuestion.get(qid);
    // A miss — wrong, or never answered — knocks the run down a step; two in
    // a row end it. See DUEL_COMBO_MISSES_TO_BREAK.
    if (!answer || !answer.correct) {
      misses++;
      run = misses >= DUEL_COMBO_MISSES_TO_BREAK ? 0 : Math.max(0, run - 1);
      if (answer) {
        summary.answered++;
        times.push(answer.answeredAtMs);
      }
      continue;
    }
    misses = 0;
    summary.answered++;
    times.push(answer.answeredAtMs);
    run++;
    summary.correct++;
    summary.bestCombo = Math.max(summary.bestCombo, run);
    const breakdown = questionPoints(answer.answeredAtMs, limitMsFor(qid), run, answer.confidence);
    summary.perQuestion.set(qid, breakdown);
    summary.points += breakdown.points;
  }

  if (times.length) summary.averageMs = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  return summary;
}

/** Exported for lib/duel/match.ts, which scores each finished round the same way a finished solo duel is scored. */
export function scoreDuel(
  questionIds: string[],
  hostUsername: string,
  guestUsername: string | null,
  answers: ScorableAnswer[],
  limitMsFor: (questionId: string) => number,
): { host: DuelPlayerSummary; guest: DuelPlayerSummary } {
  const host = scorePlayer(questionIds, answers.filter((a) => a.username === hostUsername), limitMsFor);
  const guest = guestUsername
    ? scorePlayer(questionIds, answers.filter((a) => a.username === guestUsername), limitMsFor)
    : emptySummary();

  for (const qid of questionIds) {
    const h = answers.find((a) => a.username === hostUsername && a.questionId === qid);
    const g = guestUsername ? answers.find((a) => a.username === guestUsername && a.questionId === qid) : undefined;
    if (h && (!g || h.answeredAtMs < g.answeredAtMs)) host.fastest++;
    else if (g && (!h || g.answeredAtMs < h.answeredAtMs)) guest.fastest++;
  }
  return { host, guest };
}

function randomCode(length = 5): string {
  let code = "";
  for (let i = 0; i < length; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return code;
}

/** Exported for lib/duel/match.ts, which creates duel_session rows (match rounds) the same way createDuel does. */
export async function uniqueCode(db: DrizzleDb): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    const existing = await db.select({ id: duelSession.id }).from(duelSession).where(eq(duelSession.code, code)).get();
    if (!existing) return code;
  }
  throw new Error("Impossible de générer un code de duel unique");
}

/**
 * Duels not to draw from again. Five covers an evening's play, which is when
 * a repeat is actually noticed — "on a eu la même question dans les deux".
 */
const DUEL_NO_REPEAT_SESSIONS = 5;

/**
 * Picks the questions for a new duel, avoiding those the last few duels
 * already used.
 *
 * A uniform draw looks fair per duel and isn't over a run of them: ten
 * questions drawn twice from the ~2900-question mixed pool collide about 3 %
 * of the time, and on a single subject — 100 to 200 questions — that rises to
 * 40-67 %. The solo quiz already guards against this with a recency penalty;
 * duels had nothing.
 *
 * The exclusion window narrows rather than being all-or-nothing, so a small
 * subject still yields a full round instead of falling straight back to an
 * unconstrained draw.
 */
/** Exported for lib/duel/match.ts, which draws each match round's questions the same way createDuel does. */
export async function pickDuelQuestions(count: number, mode: "qcm" | "libre", theme: string | null): Promise<string[]> {
  const db = getDuelDb();
  const all = await collectQuestionsWithTypes(db);
  const pool = all.filter((q) => q.mode === mode && matchesTheme(q.types, theme ?? "culture-generale"));

  const recent = await db
    .select({ questionIds: duelSession.questionIds })
    .from(duelSession)
    .orderBy(desc(duelSession.createdAt))
    .limit(DUEL_NO_REPEAT_SESSIONS)
    .all();

  for (let keep = recent.length; keep > 0; keep--) {
    const used = new Set(recent.slice(0, keep).flatMap((r) => r.questionIds));
    const fresh = pool.filter((q) => !used.has(q.id));
    if (fresh.length >= count) {
      return shuffled(fresh)
        .slice(0, count)
        .map((q) => q.id);
    }
  }

  return shuffled(pool)
    .slice(0, count)
    .map((q) => q.id);
}

/**
 * Raw (unshuffled — choices keep their authored order) question rows by id,
 * for the duel's live state. Exported for lib/duel/match.ts.
 *
 * Single point of resolution for both pools: ids from the demo set
 * (lib/duel/demo-questions.ts) are answered locally, everything else goes
 * through the usual quiz_question/document join. Every caller downstream —
 * getDuelState, listDuelHistory, scoreMatchRounds — inherits demo support
 * for free from this one function.
 */
export async function getQuestionsByIds(db: DrizzleDb, ids: string[]): Promise<Map<string, SessionQuestion>> {
  if (ids.length === 0) return new Map();
  const demoIds = new Set(ids.filter((id) => id.startsWith("demo-")));
  const realIds = ids.filter((id) => !demoIds.has(id));

  const result = new Map<string, SessionQuestion>();
  for (const question of DEMO_QUESTIONS) {
    if (demoIds.has(question.id)) result.set(question.id, question);
  }

  if (realIds.length > 0) {
    const rows = await db
      .select({
        id: quizQuestion.id,
        mode: quizQuestion.mode,
        question: quizQuestion.question,
        choices: quizQuestion.choices,
        answer: quizQuestion.answer,
        acceptedAnswers: quizQuestion.acceptedAnswers,
        explanation: quizQuestion.explanation,
        image: quizQuestion.image,
        mnemonic: quizQuestion.mnemonic,
        choiceNotes: quizQuestion.choiceNotes,
        documentId: document.id,
        documentTitle: document.title,
        documentSlug: document.slug,
      })
      .from(quizQuestion)
      .innerJoin(document, eq(document.id, quizQuestion.documentId))
      .where(inArray(quizQuestion.id, realIds))
      .all();
    for (const row of rows) result.set(row.id, row);
  }

  return result;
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
      ...(againstBot ? { guestUsername: DUEL_BOT_USERNAME, guestReady: true } : {}),
    })
    .returning()
    .get();
  return { id: session.id, code: session.code };
}

export type JoinDuelResult = { id: string } | { error: "not_found" | "full" };

export async function joinDuel(code: string, guestUsername: string): Promise<JoinDuelResult> {
  const db = getDuelDb();
  const session = await db
    .select()
    .from(duelSession)
    .where(eq(duelSession.code, code.trim().toUpperCase()))
    .get();
  if (!session) return { error: "not_found" };
  if (session.guestUsername && session.guestUsername !== guestUsername) return { error: "full" };
  if (!session.guestUsername) {
    await db.update(duelSession).set({ guestUsername }).where(eq(duelSession.id, session.id)).run();
  }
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

export async function setDuelReady(duelId: string, username: string) {
  const db = getDuelDb();
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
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
      .set({ status: "playing" as const, questionStartedAt: new Date(Date.now() + DUEL_COUNTDOWN_SECONDS * 1000) })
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
 */
export async function submitDuelAnswer(
  duelId: string,
  username: string,
  questionId: string,
  correct: boolean,
  choice: string,
  answeredAtMs: number,
) {
  const db = getDuelDb();
  const session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session || session.status !== "playing" || !session.questionStartedAt) return;
  if (session.questionIds[session.currentIndex] !== questionId) return;

  const byId = await getQuestionsByIds(db, [questionId]);
  const limitMs = questionTimerSeconds(byId.get(questionId) ?? null, session.timerSeconds) * 1000;
  if (Date.now() - session.questionStartedAt.getTime() > limitMs) return;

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
 * Moves the shared end-of-duel reveal on by one question.
 *
 * Either player can press it and both screens follow, so the reveal is
 * watched together rather than each racing ahead alone. The index guard means
 * two simultaneous presses advance one step, not two.
 */
/**
 * Starts the reveal. Shared, like everything else about it: one of you
 * presses, both screens leave the end-of-duel card together.
 *
 * The guard makes it idempotent — a second press, or the other player
 * pressing at the same moment, doesn't restart the first question's beats.
 */
export async function startDuelReveal(duelId: string) {
  const db = getDuelDb();
  await db
    .update(duelSession)
    .set({ revealStartedAt: new Date() })
    .where(and(eq(duelSession.id, duelId), isNull(duelSession.revealStartedAt)))
    .run();
}

export async function advanceDuelReveal(duelId: string, from: number) {
  const db = getDuelDb();
  await db
    .update(duelSession)
    .set({ revealIndex: from + 1, revealStartedAt: new Date() })
    .where(and(eq(duelSession.id, duelId), eq(duelSession.revealIndex, from)))
    .run();
}

/**
 * Jumps the current question's reveal straight to its end, for both players.
 *
 * Done by backdating the shared start rather than by a per-client flag: the
 * beats are all derived from that one timestamp, so moving it is the only
 * thing needed, and skipping stays as synchronised as playing.
 */
export async function skipDuelRevealBeats(duelId: string, totalBeatMs: number) {
  const db = getDuelDb();
  await db
    .update(duelSession)
    .set({ revealStartedAt: new Date(Date.now() - totalBeatMs) })
    .where(eq(duelSession.id, duelId))
    .run();
}

/**
 * Rates an answer already committed. Kept apart from submitDuelAnswer because
 * the rating comes afterwards and off the clock: the answer's timestamp — and
 * so its speed bonus — must be fixed at the moment the answer was given, not
 * delayed by however long the player takes to judge themselves.
 *
 * The `confidence IS NULL` guard makes it write-once: a player can't revise
 * their claim after the fact.
 */
export async function setDuelConfidence(
  duelId: string,
  username: string,
  questionId: string,
  confidence: Confidence,
) {
  const db = getDuelDb();
  await db
    .update(duelAnswer)
    .set({ confidence })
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

export async function abandonDuel(duelId: string) {
  const db = getDuelDb();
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

/** Same shape as DuelPlayerSummary minus perQuestion, which is a Map and doesn't survive the JSON the client polls. */
export type DuelSummaryPayload = Omit<DuelPlayerSummary, "perQuestion">;

function toPayload(s: DuelPlayerSummary): DuelSummaryPayload {
  return {
    points: s.points,
    correct: s.correct,
    answered: s.answered,
    bestCombo: s.bestCombo,
    averageMs: s.averageMs,
    fastest: s.fastest,
  };
}

export interface DuelState {
  code: string;
  hostUsername: string;
  guestUsername: string | null;
  status: "waiting" | "playing" | "finished" | "abandoned";
  mode: "qcm" | "libre";
  theme: string | null;
  hostReady: boolean;
  guestReady: boolean;
  currentIndex: number;
  totalQuestions: number;
  question: SessionQuestion | null;
  questionStartedAtMs: number | null;
  /** This question's own clock, stretched for its length — see questionTimerSeconds. */
  timerSeconds: number;
  myAnswered: boolean;
  /** Certainty rated — which is what commits the answer, so answered-but-unrated is a state of its own. */
  myStaked: boolean;
  opponentAnswered: boolean;
  opponentStaked: boolean;
  /** Question the shared reveal is showing, once the duel is finished. */
  revealIndex: number;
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
  scores: { host: number; guest: number } | null;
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
 * The single endpoint the client polls (every 1s) while a duel is in
 * progress — it both reports state AND acts as the referee: once the current
 * question is settled and its reveal has been shown, it advances the duel
 * before responding. The `currentIndex` WHERE guard on the UPDATE makes this
 * safe if both players' polls happen to race — whichever commits first wins,
 * the other's update matches zero rows and just re-reads the fresh state.
 */
export async function getDuelState(duelId: string, viewerUsername: string): Promise<DuelState | null> {
  const db = getDuelDb();
  let session = await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get();
  if (!session) return null;

  // The question currently on screen, loaded before the referee runs because
  // its own length decides how long it stays open.
  let question: SessionQuestion | null =
    session.status === "playing"
      ? ((await getQuestionsByIds(db, [session.questionIds[session.currentIndex]])).get(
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
      const nextIndex = session.currentIndex + 1;
      const isLast = nextIndex >= session.questionIds.length;
      await db
        .update(duelSession)
        // revealStartedAt is deliberately left null here: the reveal waits to
        // be started rather than beginning the instant the last answer lands.
        // A duel that ends on a question you agonised over shouldn't cut
        // straight to the verdict.
        .set(isLast ? { status: "finished" as const } : { currentIndex: nextIndex, questionStartedAt: new Date() })
        .where(and(eq(duelSession.id, duelId), eq(duelSession.currentIndex, session.currentIndex)))
        .run();
      session = (await db.select().from(duelSession).where(eq(duelSession.id, duelId)).get()) ?? session;
      question =
        session.status === "playing"
          ? ((await getQuestionsByIds(db, [session.questionIds[session.currentIndex]])).get(
              session.questionIds[session.currentIndex],
            ) ?? null)
          : null;
      limitMs = questionTimerSeconds(question, session.timerSeconds) * 1000;
    }
  }

  const allAnswers = await db.select().from(duelAnswer).where(eq(duelAnswer.duelSessionId, duelId)).all();

  let myAnswered = false;
  let myStaked = false;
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
    opponentAnswered = !!theirs;
    opponentStaked = theirs?.confidence != null;
  } else if (session.status === "finished") {
    // Scores are only ever computed here: they aren't exposed while the duel
    // is running, and working them out needs every question's own clock,
    // which means loading every question — pointless on each 1s poll.
    const byId = await getQuestionsByIds(db, session.questionIds);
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
        hostMs: hostAnswer?.answeredAtMs ?? null,
        guestMs: guestAnswer?.answeredAtMs ?? null,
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
    status: session.status,
    mode: session.mode,
    theme: session.theme,
    hostReady: session.hostReady,
    guestReady: session.guestReady,
    currentIndex: session.currentIndex,
    totalQuestions: session.questionIds.length,
    question,
    questionStartedAtMs: session.questionStartedAt?.getTime() ?? null,
    timerSeconds: Math.round(limitMs / 1000),
    myAnswered,
    myStaked,
    opponentAnswered,
    opponentStaked,
    revealIndex: session.revealIndex,
    revealElapsedMs: session.revealStartedAt ? Date.now() - session.revealStartedAt.getTime() : null,
    scores: scored ? { host: scored.host.points, guest: scored.guest.points } : null,
    summary: scored ? { host: toPayload(scored.host), guest: toPayload(scored.guest) } : null,
    results,
  };
}

export interface DuelHistoryRow {
  id: string;
  opponent: string | null;
  myScore: number;
  opponentScore: number;
  totalQuestions: number;
  theme: string | null;
  createdAt: Date;
}

/** Past finished duels this user played, most recent first — each row links to /quiz/duel/[id], which already renders the full results screen for a finished duel. */
export async function listDuelHistory(username: string): Promise<DuelHistoryRow[]> {
  const db = getDuelDb();
  const sessions = await db
    .select()
    .from(duelSession)
    .where(and(eq(duelSession.status, "finished"), or(eq(duelSession.hostUsername, username), eq(duelSession.guestUsername, username))))
    .orderBy(desc(duelSession.createdAt))
    .all();
  if (sessions.length === 0) return [];

  const answers = await db
    .select()
    .from(duelAnswer)
    .where(
      inArray(
        duelAnswer.duelSessionId,
        sessions.map((s) => s.id),
      ),
    )
    .all();

  // Points depend on each question's own clock, which depends on its text —
  // fetched once for every question across every past duel rather than per
  // session.
  const byId = await getQuestionsByIds(db, [...new Set(sessions.flatMap((s) => s.questionIds))]);

  return sessions.map((s) => {
    const isHost = s.hostUsername === username;
    const scored = scoreDuel(
      s.questionIds,
      s.hostUsername,
      s.guestUsername,
      answers.filter((a) => a.duelSessionId === s.id),
      (qid) => questionTimerSeconds(byId.get(qid) ?? null, s.timerSeconds) * 1000,
    );
    return {
      id: s.id,
      opponent: isHost ? s.guestUsername : s.hostUsername,
      myScore: isHost ? scored.host.points : scored.guest.points,
      opponentScore: isHost ? scored.guest.points : scored.host.points,
      totalQuestions: s.questionIds.length,
      theme: s.theme,
      createdAt: s.createdAt,
    };
  });
}

export interface DuelThemeStat {
  theme: string;
  wins: number;
  losses: number;
  draws: number;
}

export interface DuelStats {
  wins: number;
  losses: number;
  draws: number;
  /** Consecutive wins/losses counting back from the most recent duel — null holder means the streak-breaking draw is the most recent result. */
  currentStreak: { result: "wins" | "losses"; length: number } | null;
  longestWinStreak: number;
  byTheme: DuelThemeStat[];
}

/** Win/loss record, streaks, and per-theme breakdown against the opponent — history is already sorted most-recent-first, reused here rather than re-querying. */
export async function getDuelStats(username: string): Promise<DuelStats> {
  const history = await listDuelHistory(username);

  let wins = 0;
  let losses = 0;
  let draws = 0;
  // history is most-recent-first — extending stops (freezes) at the first
  // entry that breaks the run, which is exactly "streak counting back from
  // today" and needs no explicit reset once broken.
  let currentStreak: DuelStats["currentStreak"] = null;
  let longestWinStreak = 0;
  const byThemeMap = new Map<string, DuelThemeStat>();

  history.forEach((h, i) => {
    const result: "wins" | "losses" | "draws" =
      h.myScore > h.opponentScore ? "wins" : h.myScore < h.opponentScore ? "losses" : "draws";
    if (result === "wins") wins++;
    else if (result === "losses") losses++;
    else draws++;

    if (i === 0) {
      currentStreak = result === "draws" ? null : { result, length: 1 };
    } else if (currentStreak && result === currentStreak.result) {
      currentStreak.length++;
    }

    const themeSlug = h.theme ?? "culture-generale";
    const stat = byThemeMap.get(themeSlug) ?? { theme: themeSlug, wins: 0, losses: 0, draws: 0 };
    stat[result]++;
    byThemeMap.set(themeSlug, stat);
  });

  // Longest win streak needs chronological (oldest-first) order, unlike
  // everything above.
  let runningWinStreak = 0;
  for (const h of [...history].reverse()) {
    if (h.myScore > h.opponentScore) {
      runningWinStreak++;
      longestWinStreak = Math.max(longestWinStreak, runningWinStreak);
    } else {
      runningWinStreak = 0;
    }
  }

  return {
    wins,
    losses,
    draws,
    currentStreak,
    longestWinStreak,
    byTheme: [...byThemeMap.values()].sort((a, b) => b.wins + b.losses + b.draws - (a.wins + a.losses + a.draws)),
  };
}

export interface DuelCalibrationBucket {
  confidence: Confidence;
  total: number;
  correct: number;
  accuracy: number | null;
}

const MIN_DUEL_CALIBRATION_SAMPLE = 5;

/** Same "confidence vs. actual accuracy" read as getCalibration in lib/quiz/queries.ts, scoped to duel answers — real-time pressure makes overconfidence a different (often worse) failure mode than solo quiz. */
export async function getDuelCalibration(username: string): Promise<DuelCalibrationBucket[]> {
  const db = getDuelDb();
  const rows = await db
    .select({ confidence: duelAnswer.confidence, correct: duelAnswer.correct })
    .from(duelAnswer)
    .where(and(eq(duelAnswer.username, username)))
    .all();
  const withConfidence = rows.filter((r): r is { confidence: Confidence; correct: boolean } => r.confidence !== null);

  return CONFIDENCE_OPTIONS.map(({ value: confidence }) => {
    const subset = withConfidence.filter((r) => r.confidence === confidence);
    const correct = subset.filter((r) => r.correct).length;
    return {
      confidence,
      total: subset.length,
      correct,
      accuracy: subset.length >= MIN_DUEL_CALIBRATION_SAMPLE ? correct / subset.length : null,
    };
  });
}
