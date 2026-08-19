"use client";

import { useCountUp } from "@/components/quiz/use-count-up";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";

/**
 * One player's answer, as a chat message rather than a table cell.
 *
 * `stakeEmoji` exists because the "réponse" chapter of the projecteur
 * layout no longer sits next to the stake-card chapter — most scripts
 * fully reveal both confidences before any bubble, so it's redundant
 * there, but pari-perdu specifically reveals the second player's
 * confidence in the very same step as their bubble (their card never
 * gets its own dedicated moment once the spotlight has moved on to
 * bubbles) — passed only once that side's stake is actually shown, so
 * nothing here can leak a confidence the reveal script hasn't reached yet.
 */
export function Bubble({
  who,
  choice,
  correct,
  breakdown,
  scoring,
  settled,
  side,
  stakeEmoji,
}: {
  who: string;
  choice: string | null;
  correct: boolean | null;
  breakdown: DuelPointsBreakdown | null;
  scoring: boolean;
  settled: boolean;
  side: "left" | "right";
  stakeEmoji?: string | null;
}) {
  const scored = scoring && correct && breakdown;
  const total = useCountUp(scored ? breakdown.points : 0, 800, 250);
  const tone = !settled ? "bg-card" : correct ? "bg-emerald-500/15" : "bg-red-500/15";
  const rim = !settled ? undefined : correct ? "var(--candy-win)" : "var(--candy-lose)";

  return (
    <div className={`duel-bubble flex flex-col ${side === "right" ? "items-end" : "items-start"}`}>
      <span className="mb-0.5 px-2 text-[0.65rem] text-muted-foreground">
        {stakeEmoji && <span className="mr-1">{stakeEmoji}</span>}
        {who}
      </span>
      <div
        className={`max-w-[80%] rounded-3xl border-[3px] border-foreground/15 px-4 py-2.5 text-base font-semibold transition-colors duration-700 ${tone} ${
          side === "right" ? "rounded-br-md" : "rounded-bl-md"
        }`}
        style={rim ? { borderColor: rim } : undefined}
      >
        {choice ?? <span className="italic text-muted-foreground">pas de réponse</span>}
        {settled && correct !== null && (
          <span
            className="ml-2 font-black"
            style={{ color: correct ? "var(--candy-win)" : "var(--candy-lose)" }}
          >
            {correct ? "✓" : "✗"}
          </span>
        )}
        {scoring && correct && (
          <span className="ml-2 text-lg font-black tabular-nums" style={{ color: "var(--candy-win)" }}>
            +{total}
          </span>
        )}
      </div>
    </div>
  );
}
