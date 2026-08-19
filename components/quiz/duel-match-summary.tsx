"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useCountUp } from "@/components/quiz/use-count-up";
import { playerName } from "@/lib/duel/display";
import { playoffLabel } from "@/lib/duel/match-format";
import { NAV_BACK } from "@/lib/nav/transition";
import type { DuelMatchState } from "@/lib/duel/match";

/** Final screen of a Playoffs match — the per-round breakdown a DuelResults screen already gave for each round, at match granularity. */
export function DuelMatchSummary({
  state,
  isHost,
  myUsername,
  opponentUsername,
  themeNames,
  playFx,
}: {
  state: DuelMatchState;
  isHost: boolean;
  myUsername: string;
  opponentUsername: string | null;
  themeNames: Map<string, string>;
  playFx: (name: DuelSound, gain?: number) => void;
}) {
  const me = playerName(myUsername);
  const them = playerName(opponentUsername);

  const myWins = isHost ? state.hostWins : state.guestWins;
  const theirWins = isHost ? state.guestWins : state.hostWins;
  const won = state.matchWinner === (isHost ? "host" : "guest");
  const lost = state.matchWinner !== null && state.matchWinner !== "draw" && !won;

  const myWinsCount = useCountUp(myWins);
  const theirWinsCount = useCountUp(theirWins);

  useEffect(() => {
    playFx(won ? "win" : lost ? "fail" : "rollup", won ? 1 : 0.7);
  }, [won, lost, playFx]);

  useEffect(() => {
    if (!won) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    import("canvas-confetti").then(({ default: confetti }) => {
      if (cancelled) return;
      const colors = ["#2ab8e0", "#ff7ab8", "#ffc63d", "#35c86f", "#a46bff"];
      const burst = (x: number, delay: number) => {
        timers.push(
          setTimeout(() => {
            confetti({ particleCount: 120, spread: 80, origin: { x, y: 0.3 }, colors, scalar: 1.2 });
          }, delay),
        );
      };
      burst(0.5, 0);
      burst(0.15, 220);
      burst(0.85, 440);
      burst(0.5, 700);
    });
    return () => {
      cancelled = true;
      for (const t of timers) clearTimeout(t);
    };
  }, [won]);

  const outcome = won ? "Victoire du match !" : lost ? "Défaite" : "Match nul";

  return (
    <div className="relative z-10 mx-auto max-w-2xl px-6 py-10">
      <p className="duel-rise mb-2 text-center text-xs font-black uppercase tracking-widest text-muted-foreground">
        {playoffLabel(state.maxRounds)}
      </p>
      <h1
        className="duel-boing candy-title mb-1 text-center text-5xl sm:text-6xl"
        style={{ color: won ? "var(--candy-win)" : "var(--candy-p2)" }}
      >
        {outcome}
      </h1>
      <p className="duel-rise mb-8 text-center text-xs text-muted-foreground" style={{ animationDelay: "120ms" }}>
        {state.rounds.filter((r) => r.status === "finished" || r.status === "abandoned").length} manches jouées
      </p>

      <div className="mb-8 flex items-end justify-center gap-8 text-center">
        <div>
          <p
            className="candy-title text-5xl tabular-nums"
            style={{ color: myWins >= theirWins ? "var(--candy-p1)" : "var(--muted-foreground)" }}
          >
            {myWinsCount}
          </p>
          <p className="text-xs text-muted-foreground">{me}</p>
        </div>
        <p className="pb-2 text-xl text-muted-foreground">—</p>
        <div>
          <p
            className="candy-title text-5xl tabular-nums"
            style={{ color: theirWins >= myWins ? "var(--candy-p2)" : "var(--muted-foreground)" }}
          >
            {theirWinsCount}
          </p>
          <p className="text-xs text-muted-foreground">{them}</p>
        </div>
      </div>

      <ul className="mb-8 divide-y divide-border">
        {state.rounds
          .filter((r) => r.sessionId)
          .map((r) => {
            const mineWon = r.winner === (isHost ? "host" : "guest");
            const theirsWon = r.winner !== null && r.winner !== "draw" && !mineWon;
            const myPoints = isHost ? r.hostPoints : r.guestPoints;
            const theirPoints = isHost ? r.guestPoints : r.hostPoints;
            return (
              <li key={r.round} className="duel-rise flex items-center justify-between gap-3 py-3 text-sm" style={{ animationDelay: `${r.round * 80}ms` }}>
                <span className="flex items-center gap-2">
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[0.65rem] font-black"
                    style={{
                      borderColor: mineWon ? "var(--candy-p1)" : theirsWon ? "var(--candy-p2)" : "var(--border)",
                      background: mineWon ? "var(--candy-p1)" : theirsWon ? "var(--candy-p2)" : "transparent",
                      color: mineWon || theirsWon ? "#fff" : "var(--muted-foreground)",
                    }}
                  >
                    {r.round}
                  </span>
                  <span>{r.theme ? (themeNames.get(r.theme) ?? r.theme) : "Culture générale"}</span>
                </span>
                <span className="text-muted-foreground">
                  {r.status === "abandoned" ? "abandonnée" : `${myPoints ?? "—"} – ${theirPoints ?? "—"}`}
                </span>
              </li>
            );
          })}
      </ul>

      <Link href="/" transitionTypes={[NAV_BACK]} className="candy-btn mt-2 inline-block bg-card px-6 py-3 text-base">
        Nouveau match
      </Link>
    </div>
  );
}
