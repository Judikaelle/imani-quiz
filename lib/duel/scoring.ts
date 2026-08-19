import { type Confidence, CONFIDENCE_MULTIPLIER } from "@/lib/quiz/confidence";
import type { SessionQuestion } from "@/lib/quiz/queries";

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

/** Same shape as DuelPlayerSummary minus perQuestion, which is a Map and doesn't survive the JSON the client polls. */
export type DuelSummaryPayload = Omit<DuelPlayerSummary, "perQuestion">;

export function toPayload(s: DuelPlayerSummary): DuelSummaryPayload {
  return {
    points: s.points,
    correct: s.correct,
    answered: s.answered,
    bestCombo: s.bestCombo,
    averageMs: s.averageMs,
    fastest: s.fastest,
  };
}
