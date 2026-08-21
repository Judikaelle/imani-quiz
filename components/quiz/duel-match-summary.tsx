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
    <div className="relative z-10 mx-auto w-full max-w-5xl px-10 py-10">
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

      {/* Une carte par manche plutôt qu'une ligne de liste : la largeur
          permet de les aligner, et la grille se replie d'elle-même sur les
          formats longs, où un BO21 ferait vingt-et-une lignes. */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.rounds
          .filter((r) => r.sessionId)
          .map((r) => {
            const mineWon = r.winner === (isHost ? "host" : "guest");
            const theirsWon = r.winner !== null && r.winner !== "draw" && !mineWon;
            const myPoints = isHost ? r.hostPoints : r.guestPoints;
            const theirPoints = isHost ? r.guestPoints : r.hostPoints;
            const tone = mineWon ? "var(--candy-p1)" : theirsWon ? "var(--candy-p2)" : "var(--border)";
            return (
              <div
                key={r.round}
                className="duel-rise candy-card p-5"
                style={{ animationDelay: `${r.round * 80}ms`, borderColor: tone }}
              >
                <div className="mb-3 flex items-center gap-2.5">
                  <span
                    className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black"
                    style={{
                      borderColor: tone,
                      background: mineWon || theirsWon ? tone : "transparent",
                      color: mineWon || theirsWon ? "#fff" : "var(--muted-foreground)",
                    }}
                  >
                    {r.round}
                  </span>
                  <span className="text-sm font-black">
                    {r.theme ? (themeNames.get(r.theme) ?? r.theme) : "Culture générale"}
                  </span>
                </div>
                {r.status === "abandoned" ? (
                  <p className="text-sm text-muted-foreground">Manche abandonnée</p>
                ) : (
                  <p className="flex items-baseline gap-2">
                    <span className="candy-title text-3xl tabular-nums" style={{ color: mineWon ? "var(--candy-p1)" : "var(--muted-foreground)" }}>
                      {myPoints ?? "—"}
                    </span>
                    <span className="text-lg font-black text-muted-foreground">
                      – {theirPoints ?? "—"}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
      </div>

      <Link href="/" transitionTypes={[NAV_BACK]} className="candy-btn mt-2 inline-block bg-card px-6 py-3 text-base">
        Nouveau match
      </Link>
    </div>
  );
}
