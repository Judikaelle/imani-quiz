"use client";

import { CONFIDENCE_BY_VALUE, type Confidence, CONFIDENCE_RANK } from "@/lib/quiz/confidence";

/** One player's declared certainty — the heart of the reveal, so it gets the room. */
export function StakeCard({
  who,
  stake,
  side,
  outcome,
  spotlit,
}: {
  who: string;
  stake: Confidence | null;
  side: "left" | "right";
  outcome: boolean | null;
  /** The pari-perdu script leaves this card alone on screen — it grows for it. */
  spotlit?: boolean;
}) {
  const opt = stake ? CONFIDENCE_BY_VALUE[stake] : null;
  const rank = stake ? CONFIDENCE_RANK[stake] : -1;
  const twist =
    outcome === null || rank < 0
      ? null
      : rank >= 3 && !outcome
        ? "pari perdu"
        : rank <= 1 && outcome
          ? "coup de chance"
          : null;

  return (
    <div
      className={`${side === "left" ? "duel-from-left" : "duel-from-right"} candy-card flex flex-1 flex-col items-center px-3 text-center transition-all duration-500 ${
        spotlit ? "py-6" : "py-4"
      }`}
    >
      <span className="text-[0.65rem] uppercase tracking-widest text-muted-foreground">{who}</span>
      <span
        className="duel-boing my-1 leading-none transition-all duration-500"
        style={{ animationDelay: "180ms", fontSize: spotlit ? "4.5rem" : "3rem" }}
      >
        {opt?.emoji ?? "—"}
      </span>
      <span className="text-sm font-bold leading-tight">{opt?.label ?? "Sans réponse"}</span>
      {twist && (
        <span className="duel-pop mt-1.5 rounded-full bg-foreground px-2 py-0.5 text-[0.65rem] font-semibold text-background">
          {twist}
        </span>
      )}
    </div>
  );
}
