"use client";

import { formatSeconds } from "@/components/quiz/reveal/format";

/** One shared timeline rather than a bar each: further left is simply earlier. */
export function TimeDuel({ myMs, theirMs, limitMs, me, them }: { myMs: number; theirMs: number; limitMs: number; me: string; them: string }) {
  const span = Math.max(limitMs, myMs, theirMs, 1);
  const gap = Math.abs(myMs - theirMs);
  const marks = [
    { who: me, ms: myMs, color: "var(--candy-p1)" },
    { who: them, ms: theirMs, color: "var(--candy-p2)" },
  ];

  return (
    <div className="duel-drop candy-panel px-4 py-3">
      <p className="mb-2 text-center text-[0.65rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
        À quel moment vous avez répondu
      </p>
      <div className="mb-1 flex justify-between text-[0.65rem] tabular-nums text-muted-foreground">
        <span>0 s</span>
        <span>{formatSeconds(span)} — fin du chrono</span>
      </div>
      <div className="relative h-2.5 rounded-full border-2 border-foreground/10 bg-accent">
        {marks.map((m) => (
          <span
            key={m.who}
            className="absolute top-1/2 size-4 -translate-y-1/2 rounded-full ring-[3px] ring-background transition-[left] duration-700 ease-out"
            style={{ left: `calc(${(m.ms / span) * 100}% - 0.5rem)`, background: m.color }}
          />
        ))}
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-xs">
        {marks.map((m) => (
          <span key={m.who} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: m.color }} />
            <span className="font-medium">{m.who}</span>
            <span className="font-black tabular-nums">{formatSeconds(m.ms)}</span>
          </span>
        ))}
      </div>
      <p className="mt-1.5 text-center text-sm font-black">
        ⚡ {formatSeconds(gap)} d&apos;avance pour {myMs <= theirMs ? me : them}
      </p>
    </div>
  );
}
