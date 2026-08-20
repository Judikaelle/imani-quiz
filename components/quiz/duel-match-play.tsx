"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { abandonDuelMatchAction } from "@/app/duel/match/actions";
import { DuelPlay } from "@/components/quiz/duel-play";
import { DuelMatchSummary } from "@/components/quiz/duel-match-summary";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import { playoffLabel } from "@/lib/duel/match-format";
import type { DuelMatchState } from "@/lib/duel/match";

/** Round-tracker bar shown above the active round's DuelPlay — one pip per round, coloured by who won it once it's decided. */
function MatchTracker({
  state,
  isHost,
  round,
  themeNames,
}: {
  state: DuelMatchState;
  isHost: boolean;
  round: number;
  themeNames: Map<string, string>;
}) {
  const myWins = isHost ? state.hostWins : state.guestWins;
  const theirWins = isHost ? state.guestWins : state.hostWins;
  const current = state.rounds.find((r) => r.round === round);
  const themeLabel = current?.theme ? (themeNames.get(current.theme) ?? current.theme) : "Culture générale";

  return (
    <div className="relative z-10 mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3 px-6 pt-6 text-xs">
      <span className="candy-panel px-3 py-1 font-black uppercase tracking-wide">{playoffLabel(state.maxRounds)}</span>
      <div className="flex items-center gap-1.5">
        {state.rounds.map((r) => {
          const mineWon = r.winner === (isHost ? "host" : "guest");
          const theirsWon = r.winner !== null && r.winner !== "draw" && !mineWon;
          const isCurrent = r.round === round;
          return (
            <span
              key={r.round}
              className="flex size-6 items-center justify-center rounded-full border-2 text-[0.65rem] font-black"
              style={{
                borderColor: mineWon
                  ? "var(--candy-p1)"
                  : theirsWon
                    ? "var(--candy-p2)"
                    : isCurrent
                      ? "var(--candy-gold)"
                      : "var(--border)",
                background: mineWon ? "var(--candy-p1)" : theirsWon ? "var(--candy-p2)" : "transparent",
                color: mineWon || theirsWon ? "#fff" : "var(--muted-foreground)",
              }}
            >
              {r.round}
            </span>
          );
        })}
      </div>
      <span className="font-black">
        {myWins}–{theirWins}
      </span>
      <span className="text-muted-foreground">· Manche {round} · {themeLabel}</span>
    </div>
  );
}

/**
 * Spells out the round's outcome and the match score right where a player
 * is already looking after a round — the running score already lives in
 * MatchTracker above, but that bar is easy to miss while the results
 * screen's own "Victoire"/"Défaite" title (about this round's points, not
 * the match) is drawing the eye instead. Only rendered once the round is
 * actually decided server-side, which — since a round finishes the moment
 * both players are done, independent of anyone watching its reveal — is
 * already true by the time this screen is reachable.
 */
function RoundBadge({ outcome, myWins, theirWins }: { outcome: "win" | "loss" | "draw"; myWins: number; theirWins: number }) {
  const tone = outcome === "win" ? "var(--candy-win)" : outcome === "loss" ? "var(--candy-lose)" : "var(--candy-gold)";
  const label = outcome === "win" ? "🏆 Manche gagnée" : outcome === "loss" ? "😔 Manche perdue" : "🤝 Manche nulle";
  return (
    <span
      className="candy-panel inline-flex items-center gap-2 px-4 py-2 text-sm font-black"
      style={{ borderColor: tone, color: tone }}
    >
      {label}
      <span className="text-muted-foreground">· Score du match {myWins}–{theirWins}</span>
    </span>
  );
}

export function DuelMatchPlay({
  matchId,
  username,
  themeNames: themeNamesRecord,
}: {
  matchId: string;
  username: string;
  /** Plain object, not a Map — this prop crosses the server/client boundary, and Map isn't a safe bet there. */
  themeNames: Record<string, string>;
}) {
  const themeNames = useMemo(() => new Map(Object.entries(themeNamesRecord)), [themeNamesRecord]);
  const [state, setState] = useState<DuelMatchState | null>(null);
  const [viewRound, setViewRound] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const playFx = useDuelSounds(true, 0.75);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/duel/match/${matchId}`);
    if (res.ok) setState(await res.json());
  }, [matchId]);

  useEffect(() => {
    // Inlined (not a bare `poll()` call) so the effect body itself never
    // synchronously touches setState — same shape as duel-play.tsx's own
    // mount-fetch.
    fetch(`/api/duel/match/${matchId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setState(data));
  }, [matchId]);

  // Keeps running independently of the active round's own DuelPlay poll
  // (which stops once that round is idle) — this is what lets the referee
  // in getDuelMatchState create the next round while a player is still
  // reviewing the current one's reveal.
  useEffect(() => {
    if (state?.status === "finished" || state?.status === "abandoned") return;
    const id = setInterval(poll, 1000);
    return () => clearInterval(id);
  }, [poll, state?.status]);

  if (!state) return <div className="mx-auto max-w-lg px-6 py-10 text-sm text-muted-foreground">Chargement…</div>;

  const isHost = username === state.hostUsername;
  const opponentUsername = isHost ? state.guestUsername : state.hostUsername;

  if (showSummary) {
    return (
      <DuelMatchSummary
        state={state}
        isHost={isHost}
        myUsername={username}
        opponentUsername={opponentUsername}
        themeNames={themeNames}
        playFx={playFx}
      />
    );
  }

  const round = state.rounds[(viewRound ?? state.activeRound) - 1];

  if (!round?.sessionId) {
    return (
      <>
        <MatchTracker state={state} isHost={isHost} round={viewRound ?? state.activeRound} themeNames={themeNames} />
        <div className="relative z-10 mx-auto max-w-lg px-6 py-10 text-center text-sm text-muted-foreground">
          Préparation de la manche…
        </div>
      </>
    );
  }

  const roundOutcome =
    round.winner === null ? null : round.winner === "draw" ? "draw" : round.winner === (isHost ? "host" : "guest") ? "win" : "loss";
  const badge = roundOutcome && (
    <RoundBadge outcome={roundOutcome} myWins={isHost ? state.hostWins : state.guestWins} theirWins={isHost ? state.guestWins : state.hostWins} />
  );

  const nextRoundInfo = state.rounds.find((r) => r.round === round.round + 1);
  const footer =
    state.matchWinner !== null && !nextRoundInfo?.sessionId ? (
      <button
        type="button"
        onClick={() => setShowSummary(true)}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-gold)", borderColor: "var(--candy-win-deep)" }}
      >
        Voir le résultat du match 🏆
      </button>
    ) : nextRoundInfo?.sessionId ? (
      <button
        type="button"
        onClick={() => setViewRound(round.round + 1)}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        Manche suivante ▶
      </button>
    ) : (
      <p className="mt-8 text-sm text-muted-foreground">Préparation de la manche suivante…</p>
    );

  return (
    <>
      <MatchTracker state={state} isHost={isHost} round={round.round} themeNames={themeNames} />
      <DuelPlay
        key={round.sessionId}
        duelId={round.sessionId}
        username={username}
        resultsBadge={badge}
        resultsFooter={footer}
        abandonAction={() => abandonDuelMatchAction(matchId)}
      />
    </>
  );
}
