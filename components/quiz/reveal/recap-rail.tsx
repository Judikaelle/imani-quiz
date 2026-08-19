"use client";

import type { RevealGroup, RevealShown } from "@/lib/duel/reveal-script";
import { CONFIDENCE_BY_VALUE, type Confidence } from "@/lib/quiz/confidence";

const chipClass = "inline-flex items-center gap-1 rounded-full border-[3px] border-border bg-card px-2.5 py-1 text-[0.65rem] font-bold whitespace-nowrap";

/**
 * What's already been revealed, filed away as one line of compact badges —
 * the trade a "projecteur" layout makes for staying a fixed height no
 * matter how far into the question the reveal has gone: past chapters don't
 * keep their full-size card around, they shrink to a one-line receipt.
 * Never shows the chapter currently in the spotlight, only the ones behind it.
 *
 * Gated on the actual `shown` fields for each chapter, not just on `group`
 * being past it: a script like pari-perdu can advance `group` to "réponse"
 * (bubbleA alone pushes it there) well before the opponent's confidence
 * (stakeB) is itself revealed — checking group alone would leak that
 * confidence into the rail before the script ever shows it on screen.
 */
export function RecapRail({
  group,
  shown,
  myStake,
  theirStake,
  myCorrect,
  theirCorrect,
  gainedMine,
  gainedTheirs,
}: {
  group: RevealGroup;
  shown: RevealShown;
  myStake: Confidence | null;
  theirStake: Confidence | null;
  myCorrect: boolean | null;
  theirCorrect: boolean | null;
  gainedMine: number;
  gainedTheirs: number;
}) {
  if (group === 0) return null;

  const confidenceDone = group > 1 && shown.stakeA && shown.stakeB;
  const reponseDone = group > 2 && shown.bubbleA && shown.bubbleB && shown.answer;
  const pointsDone = group > 3 && shown.points;

  return (
    <div className="duel-rise mt-2 flex items-center gap-1.5 overflow-hidden">
      <span className={chipClass}>✓ Question</span>
      {confidenceDone && (
        <span className={chipClass}>
          {myStake ? CONFIDENCE_BY_VALUE[myStake].emoji : "—"} · {theirStake ? CONFIDENCE_BY_VALUE[theirStake].emoji : "—"}
        </span>
      )}
      {reponseDone && (
        <span className={chipClass}>
          <span style={{ color: myCorrect ? "var(--candy-win)" : "var(--candy-lose)" }}>{myCorrect ? "✓" : "✗"}</span>
          <span className="text-muted-foreground">·</span>
          <span style={{ color: theirCorrect ? "var(--candy-win)" : "var(--candy-lose)" }}>{theirCorrect ? "✓" : "✗"}</span>
        </span>
      )}
      {pointsDone && (
        <span className={chipClass}>
          📊 +{gainedMine} / +{gainedTheirs}
        </span>
      )}
    </div>
  );
}
