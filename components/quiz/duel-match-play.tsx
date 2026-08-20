"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { abandonDuelMatchAction } from "@/app/duel/match/actions";
import { DuelPlay } from "@/components/quiz/duel-play";
import { DuelMatchSummary } from "@/components/quiz/duel-match-summary";
import { type DuelSound, useDuelSounds } from "@/components/quiz/duel-sounds";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { playoffLabel } from "@/lib/duel/match-format";
import type { DuelMatchRoundInfo, DuelMatchState } from "@/lib/duel/match";

/**
 * Round-tracker bar shown above the active round's DuelPlay — one pip per
 * round, coloured by who won it, and the running score.
 *
 * Neither is allowed to run ahead of the reveal. state.hostWins/guestWins
 * count every finished round the moment the server scores it, so the bar
 * used to flip to the new tally while the player was still watching the
 * reveal that was supposed to deliver it — the match spoiling its own
 * rounds. The score is recomputed here from the rounds the player can
 * legitimately know about instead.
 */
function MatchTracker({
  state,
  isHost,
  round,
  themeNames,
  revealedRounds,
}: {
  state: DuelMatchState;
  isHost: boolean;
  round: number;
  themeNames: Map<string, string>;
  /** Rounds whose reveal this player has actually watched, by round number. */
  revealedRounds: Set<number>;
}) {
  const me = isHost ? "host" : "guest";
  // A round already left behind is one whose result the player necessarily
  // saw on their way here — only the round on screen can still be a spoiler,
  // which also makes this survive a page reload with no stored state.
  const known = (r: DuelMatchRoundInfo) =>
    r.winner !== null && (r.round < round || revealedRounds.has(r.round));
  const myWins = state.rounds.filter((r) => known(r) && r.winner === me).length;
  const theirWins = state.rounds.filter((r) => known(r) && r.winner !== "draw" && r.winner !== me).length;
  const current = state.rounds.find((r) => r.round === round);
  const themeLabel = current?.theme ? (themeNames.get(current.theme) ?? current.theme) : "Culture générale";

  return (
    <div className="relative z-10 mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-3 px-6 pt-6 text-xs">
      <span className="candy-panel px-3 py-1 font-black uppercase tracking-wide">{playoffLabel(state.maxRounds)}</span>
      <div className="flex items-center gap-1.5">
        {state.rounds.map((r) => {
          const decided = known(r);
          const mineWon = decided && r.winner === me;
          const theirsWon = decided && r.winner !== "draw" && r.winner !== me;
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
 *
 * No spoiler risk from using state.hostWins/guestWins directly here, unlike
 * MatchTracker below: this only ever renders on the results screen of the
 * round a player is currently viewing, which by definition they've already
 * either watched the reveal of or chosen to skip — nothing later can have
 * finished yet, since a round can't reach "finished" without this same
 * player having played it.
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

/**
 * Carton de transition entre deux manches.
 *
 * Passer du tableau des scores au lobby de la manche suivante était une
 * coupure sèche : le même écran de duel réapparaissait sans rien dire de ce
 * qui venait de changer. C'est aussi le moment prévu pour révéler le thème
 * — il n'existait jusqu'ici aucun endroit où le montrer, quel que soit le
 * mode de tirage choisi à la création.
 */
function RoundIntro({
  round,
  themeLabel,
  playFx,
  onDone,
}: {
  round: number;
  themeLabel: string;
  playFx: (name: DuelSound, gain?: number) => void;
  onDone: () => void;
}) {
  return (
    <div className="relative z-10 grid min-h-[60vh] place-items-center px-6">
      <Stinger
        title={`Manche ${round}`}
        subtitle={themeLabel}
        tone="var(--candy-magic)"
        joker={false}
        playFx={playFx}
        onTear={onDone}
        autoTearMs={2600}
      />
    </div>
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
  // La manche que CE joueur regarde. Fixée une fois à l'arrivée puis avancée
  // uniquement sur « Manche suivante ».
  const [viewRound, setViewRound] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  // Grows only — DuelPlay re-signals on every render while its reveal is
  // done, so returning `prev` unchanged is what stops the update loop.
  const [revealedRounds, setRevealedRounds] = useState<Set<number>>(() => new Set());
  const markRevealed = useCallback(
    (round: number) => setRevealedRounds((prev) => (prev.has(round) ? prev : new Set(prev).add(round))),
    [],
  );
  // Non nul le temps du carton de transition, juste après avoir demandé la
  // manche suivante.
  const [introRound, setIntroRound] = useState<number | null>(null);
  const playFx = useDuelSounds(true, 0.75);

  /**
   * Enregistre un état reçu du serveur, et fixe au passage la manche
   * regardée si ce n'est pas déjà fait.
   *
   * C'est tout le correctif du reveal manquant : l'écran suivait activeRound,
   * qui avance dès que l'arbitre crée la manche suivante — c'est-à-dire à
   * l'instant précis où la précédente se termine. Les deux joueurs étaient
   * donc téléportés sur la manche suivante sans que le reveal de celle qu'ils
   * venaient de finir soit joué, et le bouton « Manche suivante », qui porte
   * le carton de transition, devenait inatteignable pour tout le monde.
   *
   * La manche affichée appartient maintenant au joueur : posée à l'arrivée,
   * avancée seulement quand il le demande. L'arbitre, lui, continue de
   * préparer la suite en fond.
   */
  const applyState = useCallback((data: DuelMatchState) => {
    setState(data);
    setViewRound((prev) => prev ?? data.activeRound);
  }, []);

  const poll = useCallback(async () => {
    const res = await fetch(`/api/duel/match/${matchId}`);
    if (res.ok) applyState(await res.json());
  }, [matchId, applyState]);

  useEffect(() => {
    // Inlined (not a bare `poll()` call) so the effect body itself never
    // synchronously touches setState — same shape as duel-play.tsx's own
    // mount-fetch.
    fetch(`/api/duel/match/${matchId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && applyState(data));
  }, [matchId, applyState]);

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
        <MatchTracker
          state={state}
          isHost={isHost}
          round={viewRound ?? state.activeRound}
          themeNames={themeNames}
          revealedRounds={revealedRounds}
        />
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
        onClick={() => {
          setViewRound(round.round + 1);
          setIntroRound(round.round + 1);
        }}
        className="candy-btn mt-8 px-6 py-3 text-base text-white"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        Manche suivante ▶
      </button>
    ) : (
      <p className="mt-8 text-sm text-muted-foreground">Préparation de la manche suivante…</p>
    );

  const roundThemeLabel = round.theme ? (themeNames.get(round.theme) ?? round.theme) : "Culture générale";

  return (
    <>
      <MatchTracker
        state={state}
        isHost={isHost}
        round={round.round}
        themeNames={themeNames}
        revealedRounds={revealedRounds}
      />
      {introRound === round.round ? (
        <RoundIntro
          round={round.round}
          themeLabel={roundThemeLabel}
          playFx={playFx}
          onDone={() => setIntroRound(null)}
        />
      ) : (
        <DuelPlay
          key={round.sessionId}
          duelId={round.sessionId}
          username={username}
          resultsBadge={badge}
          resultsFooter={footer}
          abandonAction={() => abandonDuelMatchAction(matchId)}
          onRevealDone={() => markRevealed(round.round)}
        />
      )}
    </>
  );
}
