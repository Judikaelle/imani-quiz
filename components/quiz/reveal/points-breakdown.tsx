"use client";

import { formatMultiplier } from "@/components/quiz/reveal/format";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";

/** Where each player's points came from, line by line, with the two side by side. */
export function PointsBreakdown({
  mine,
  theirs,
  myCorrect,
  theirCorrect,
  me,
  them,
}: {
  mine: DuelPointsBreakdown | null;
  theirs: DuelPointsBreakdown | null;
  myCorrect: boolean | null;
  theirCorrect: boolean | null;
  me: string;
  them: string;
}) {
  const a = myCorrect && mine ? mine : null;
  const b = theirCorrect && theirs ? theirs : null;

  const rows = [
    { label: "Base", left: a ? `${a.base}` : "0", right: b ? `${b.base}` : "0", lv: a?.base ?? 0, rv: b?.base ?? 0 },
    { label: "Vitesse", left: a ? `+${a.speed}` : "—", right: b ? `+${b.speed}` : "—", lv: a?.speed ?? 0, rv: b?.speed ?? 0 },
    {
      label: "Série",
      left: a ? formatMultiplier(a.comboMultiplier) : "—",
      right: b ? formatMultiplier(b.comboMultiplier) : "—",
      lv: a?.comboMultiplier ?? 0,
      rv: b?.comboMultiplier ?? 0,
    },
    {
      label: "Certitude",
      left: a ? formatMultiplier(a.confidenceMultiplier) : "—",
      right: b ? formatMultiplier(b.confidenceMultiplier) : "—",
      lv: a?.confidenceMultiplier ?? 0,
      rv: b?.confidenceMultiplier ?? 0,
    },
    { label: "Total", left: `${a?.points ?? 0}`, right: `${b?.points ?? 0}`, lv: a?.points ?? 0, rv: b?.points ?? 0 },
  ];

  return (
    <div className="duel-drop candy-panel px-4 py-3">
      <p className="mb-1 text-center text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
        D&apos;où viennent les points
      </p>
      <div className="mb-1 grid grid-cols-[1fr_auto_1fr] gap-2 text-[0.65rem] font-bold uppercase tracking-widest">
        <span className="text-right" style={{ color: "var(--candy-p1)" }}>
          {me}
        </span>
        <span className="min-w-24" />
        <span style={{ color: "var(--candy-p2)" }}>{them}</span>
      </div>
      {rows.map((r, i) => {
        const total = r.label === "Total";
        const leftWins = r.lv > r.rv;
        const rightWins = r.rv > r.lv;
        return (
          <div
            key={r.label}
            className={`duel-rise grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-1.5 ${total ? "border-t-2 border-foreground/15 pt-2" : ""}`}
            style={{ animationDelay: `${120 + i * 110}ms` }}
          >
            <span
              className={`text-right tabular-nums ${total ? "text-2xl font-black" : "text-base font-bold"} ${leftWins ? "" : "opacity-45"}`}
              style={leftWins ? { color: "var(--candy-p1)" } : undefined}
            >
              {r.left}
            </span>
            <span className="min-w-24 text-center text-[0.65rem] font-bold uppercase tracking-widest text-muted-foreground">
              {leftWins && <span style={{ color: "var(--candy-p1)" }}>◂ </span>}
              {r.label}
              {rightWins && <span style={{ color: "var(--candy-p2)" }}> ▸</span>}
            </span>
            <span
              className={`tabular-nums ${total ? "text-2xl font-black" : "text-base font-bold"} ${rightWins ? "" : "opacity-45"}`}
              style={rightWins ? { color: "var(--candy-p2)" } : undefined}
            >
              {r.right}
            </span>
          </div>
        );
      })}
    </div>
  );
}
