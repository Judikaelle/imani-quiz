"use client";

import { useEffect, useRef, useState } from "react";
import { DuelChart } from "@/components/quiz/duel-chart";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { Bubble } from "@/components/quiz/reveal/bubble";
import { MOOD, titleFor } from "@/components/quiz/reveal/headline";
import { PointsBreakdown } from "@/components/quiz/reveal/points-breakdown";
import { RecapRail } from "@/components/quiz/reveal/recap-rail";
import { RevealGate } from "@/components/quiz/reveal/reveal-gate";
import { ScoreBoard } from "@/components/quiz/reveal/score-board";
import { StakeCard } from "@/components/quiz/reveal/stake-card";
import { Stinger } from "@/components/quiz/reveal/stinger";
import { TimeDuel } from "@/components/quiz/reveal/time-duel";
import { useSharedClock } from "@/components/quiz/reveal/use-shared-clock";
import { playerName } from "@/lib/duel/display";
import type { DuelResultRow, DuelState } from "@/lib/duel/queries";
import { activeGroup, revealScript, shownAt, stepAt, stepBoundaries } from "@/lib/duel/reveal-script";
import { CONFIDENCE_BY_VALUE, CONFIDENCE_RANK } from "@/lib/quiz/confidence";

/**
 * End-of-duel reveal, run once the duel is over and nothing has been shown
 * yet — neither player learnt during the game whether any answer was right.
 *
 * Two things drive it. Its *pace* comes from one server-side clock, so both
 * screens are on the same beat: timed from each client's own arrival, whoever
 * polled first started up to a second early and stayed that far ahead. Its
 * *shape* comes from lib/duel/reveal-script.ts, which tells each question
 * differently depending on what happened — a question both players missed no
 * longer takes as long as one that turned the duel around.
 *
 * The chapter components (StakeCard, Bubble, PointsBreakdown, TimeDuel,
 * Stinger, ScoreBoard, RecapRail, RevealGate) and the narrative copy
 * (titleFor/MOOD in ./reveal/headline) live under components/quiz/reveal/ —
 * this file is only the orchestration: which chapter is in the spotlight,
 * the question's typing effect, and wiring the shared clock to the script.
 */
const TYPING_START_MS = 600;
const TYPING_WINDOW_MS = 6000;
const TYPING_MAX_MS_PER_CHAR = 110;
const STINGER_MS = 5000;

export function DuelReveal({
  state,
  isHost,
  myUsername,
  opponentUsername,
  onStart,
  onAdvance,
  onSkipBeats,
  onDone,
  playFx,
}: {
  state: DuelState;
  isHost: boolean;
  myUsername: string;
  opponentUsername: string | null;
  onStart: () => void;
  onAdvance: (from: number) => void;
  onSkipBeats: (totalMs: number) => void;
  onDone: () => void;
  playFx: (name: DuelSound, gain?: number) => void;
}) {
  const results = state.results ?? [];
  const index = Math.min(state.revealIndex, Math.max(0, results.length - 1));
  const row: DuelResultRow | undefined = results[index];
  const elapsedMs = useSharedClock(state.revealElapsedMs, state.revealIndex);
  const lastCue = useRef("");
  // Un carton décollé au clic ne doit pas réapparaître tant que sa fenêtre
  // court : on retient son titre plutôt qu'un simple booléen, sinon le second
  // carton d'une même question naîtrait déjà décollé.
  const [tornCard, setTornCard] = useState<string | null>(null);

  useEffect(() => {
    if (results.length === 0 || state.revealIndex >= results.length) onDone();
  }, [results.length, state.revealIndex, onDone]);

  const me = playerName(myUsername);
  const them = playerName(opponentUsername);

  const pointsOf = (r: DuelResultRow, mineSide: boolean) => (isHost === mineSide ? r.hostPoints : r.guestPoints);
  const minePoints = results.map((r) => pointsOf(r, true));
  const theirPoints = results.map((r) => pointsOf(r, false));

  const beforeMine = minePoints.slice(0, index).reduce((a, b) => a + b, 0);
  const beforeTheirs = theirPoints.slice(0, index).reduce((a, b) => a + b, 0);
  const afterMine = beforeMine + (row ? pointsOf(row, true) : 0);
  const afterTheirs = beforeTheirs + (row ? pointsOf(row, false) : 0);
  const leadChanged =
    Math.sign(beforeMine - beforeTheirs) !== Math.sign(afterMine - afterTheirs) &&
    Math.sign(afterMine - afterTheirs) !== 0 &&
    (beforeMine > 0 || beforeTheirs > 0);

  const myCorrect = row ? (isHost ? row.hostCorrect : row.guestCorrect) : null;
  const theirCorrect = row ? (isHost ? row.guestCorrect : row.hostCorrect) : null;
  const myStake = row ? (isHost ? row.hostConfidence : row.guestConfidence) : null;
  const theirStake = row ? (isHost ? row.guestConfidence : row.hostConfidence) : null;
  const myMs = row ? (isHost ? row.hostMs : row.guestMs) : null;
  const theirMs = row ? (isHost ? row.guestMs : row.hostMs) : null;
  const myBreakdown = row ? (isHost ? row.hostBreakdown : row.guestBreakdown) : null;
  const theirBreakdown = row ? (isHost ? row.guestBreakdown : row.hostBreakdown) : null;
  const last = index === results.length - 1;

  const script = revealScript({
    stakeA: myStake,
    stakeB: theirStake,
    correctA: myCorrect,
    correctB: theirCorrect,
    msA: myMs,
    msB: theirMs,
    leadChanged,
    last,
  });
  const stepIndex = stepAt(script, elapsedMs);
  const shown = shownAt(script, stepIndex);
  const bounds = stepBoundaries(script);

  // One sound per step, on the transition rather than on every render. Keyed
  // by question too, or moving on would replay whatever the last one ended on.
  useEffect(() => {
    if (!row) return;
    const key = `${row.question.id}:${stepIndex}`;
    if (lastCue.current === key) return;
    lastCue.current = key;
    const cue = script.steps[stepIndex]?.sound;
    if (cue) playFx(cue.name, cue.gain);
  }, [stepIndex, row, script, playFx]);

  if (!row || state.revealIndex >= results.length) return null;
  if (state.revealElapsedMs === null) {
    return <RevealGate total={results.length} onStart={onStart} onDone={onDone} />;
  }

  const mood = MOOD[script.mood];
  const done = stepIndex >= script.steps.length - 1 && elapsedMs >= bounds[script.steps.length] - 400;

  // Typed out from the shared clock, so both screens are on the same character.
  const text = row.question.question;
  const perChar = Math.min(TYPING_MAX_MS_PER_CHAR, TYPING_WINDOW_MS / Math.max(1, text.length));
  const typed = Math.max(0, Math.min(text.length, Math.floor((elapsedMs - TYPING_START_MS) / perChar)));

  const headlineCard = titleFor(
    script.id,
    me,
    them,
    myCorrect,
    theirCorrect,
    myMs,
    theirMs,
    afterMine,
    afterTheirs,
    myStake ? CONFIDENCE_RANK[myStake] : -1,
    theirStake ? CONFIDENCE_RANK[theirStake] : -1,
    row.question.id,
  );
  const stingerOpen =
    script.stingerAfter !== null &&
    headlineCard !== null &&
    elapsedMs >= bounds[script.stingerAfter + 1] &&
    elapsedMs < bounds[script.stingerAfter + 1] + STINGER_MS &&
    tornCard !== headlineCard?.title;

  // In the pari-perdu script one card stands alone; it grows while it does.
  const spotlitMine = script.id === "pari-perdu" && shown.stakeA && !shown.stakeB;
  const spotlitTheirs = script.id === "pari-perdu" && shown.stakeB && !shown.stakeA;

  const group = activeGroup(shown);

  return (
    <div
      className="relative z-10 mx-auto flex h-[calc(100dvh-5rem)] w-full max-w-5xl flex-col overflow-hidden px-10 py-4 transition-colors duration-700"
      style={{ background: mood.wash }}
    >
      {stingerOpen && headlineCard && (
        <Stinger
          key={headlineCard.title}
          title={headlineCard.title}
          subtitle={headlineCard.subtitle}
          tone={headlineCard.tone}
          joker={headlineCard.joker}
          playFx={playFx}
          onTear={() => setTornCard(headlineCard.title)}
        />
      )}

      <ScoreBoard
        mine={shown.points ? afterMine : beforeMine}
        theirs={shown.points ? afterTheirs : beforeTheirs}
        me={me}
        them={them}
        gainedMine={pointsOf(row, true)}
        gainedTheirs={pointsOf(row, false)}
        showGains={shown.points}
      />

      <div className="mt-3 flex items-center justify-between gap-3">
        {!done ? (
          <button type="button" onClick={() => onSkipBeats(script.totalMs)} className="candy-btn bg-card px-4 py-2 text-sm">
            Tout afficher
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAdvance(state.revealIndex)}
            className="duel-pop candy-btn px-5 py-2 text-sm text-white"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            {last ? "Voir le résultat" : "Question suivante ›"}
          </button>
        )}
        <div className="flex items-center gap-1.5">
          {script.label && (
            <span className="mr-1 text-[0.65rem] font-black uppercase tracking-widest" style={{ color: mood.tone }}>
              {script.label}
            </span>
          )}
          {script.steps.map((_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: les temps n'ont pas d'autre identité que leur rang
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${i <= stepIndex ? "w-4 bg-foreground" : "w-2 bg-border"}`}
            />
          ))}
          <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">
            {index + 1}/{results.length}
          </span>
        </div>
      </div>

      <RecapRail
        group={group}
        shown={shown}
        myStake={myStake}
        theirStake={theirStake}
        myCorrect={myCorrect}
        theirCorrect={theirCorrect}
        gainedMine={pointsOf(row, true)}
        gainedTheirs={pointsOf(row, false)}
      />

      {/* Le projecteur : un seul chapitre à la fois, en grand. Ce qui a déjà
          été révélé vit dans le fil de rappel ci-dessus plutôt que de rester
          empilé ici — la hauteur ne dépend donc jamais du nombre d'étapes
          déjà passées, seulement de celle en cours, et l'écran ne déborde
          jamais. */}
      <div className="mt-3 flex min-h-0 flex-1 items-center justify-center">
        {group === 0 && (
          <div key={row.question.id} className="duel-curtain candy-card w-full px-6 py-8">
            {row.question.image && typed >= text.length && (
              // eslint-disable-next-line @next/next/no-img-element -- illustration distante (Wikimedia), pas un asset local optimisable
              <img src={row.question.image} alt="" className="duel-rise mx-auto mb-4 max-h-32 w-auto rounded-xl border-[3px] border-foreground/15 object-contain" />
            )}
            <p className="line-clamp-6 text-center text-2xl font-extrabold leading-snug sm:text-3xl">
              {text.slice(0, typed)}
              {typed < text.length && <span className="duel-caret font-normal text-muted-foreground">▌</span>}
            </p>
          </div>
        )}

        {group === 1 && (
          <div className="w-full">
            <p className="duel-rise mb-3 text-center text-[0.65rem] font-black uppercase tracking-[0.25em] text-muted-foreground">
              Ce que vous annonciez
            </p>
            <div className="flex items-stretch justify-center gap-3">
              {shown.stakeA ? (
                <StakeCard who={me} stake={myStake} side="left" outcome={shown.answer ? myCorrect : null} spotlit={spotlitMine} />
              ) : (
                <div className="flex flex-1 items-center justify-center rounded-2xl border-[3px] border-dashed border-border px-3 py-8">
                  <span className="duel-pulse text-4xl text-muted-foreground">?</span>
                </div>
              )}
              <span className="duel-slam self-center text-sm font-black text-muted-foreground">VS</span>
              {shown.stakeB ? (
                <StakeCard who={them} stake={theirStake} side="right" outcome={shown.answer ? theirCorrect : null} spotlit={spotlitTheirs} />
              ) : (
                <div className="flex flex-1 items-center justify-center rounded-2xl border-[3px] border-dashed border-border px-3 py-8">
                  <span className="duel-pulse text-4xl text-muted-foreground">?</span>
                </div>
              )}
            </div>
          </div>
        )}

        {group === 2 && (
          <div className="w-full max-w-2xl space-y-2.5">
            <div className="candy-card px-4 py-3">
              <p className="line-clamp-2 text-sm font-bold text-muted-foreground">{row.question.question}</p>
              {shown.answer && (
                <p
                  className="duel-sweep duel-halo relative mt-2.5 rounded-2xl border-[3px] px-4 py-2.5 text-base font-black"
                  style={{
                    ["--duel-halo" as string]: "var(--candy-win)",
                    borderColor: "var(--candy-win)",
                    background: "color-mix(in srgb, var(--candy-win) 15%, transparent)",
                    color: "var(--candy-win-deep)",
                  }}
                >
                  {row.question.answer}
                </p>
              )}
            </div>
            {shown.bubbleA && (
              <Bubble
                who={me}
                choice={isHost ? row.hostChoice : row.guestChoice}
                correct={myCorrect}
                breakdown={myBreakdown}
                scoring={shown.points}
                settled={shown.answer}
                side="left"
                stakeEmoji={shown.stakeA && myStake ? CONFIDENCE_BY_VALUE[myStake].emoji : null}
              />
            )}
            {shown.bubbleB && (
              <Bubble
                who={them}
                choice={isHost ? row.guestChoice : row.hostChoice}
                correct={theirCorrect}
                breakdown={theirBreakdown}
                scoring={shown.points}
                settled={shown.answer}
                side="right"
                stakeEmoji={shown.stakeB && theirStake ? CONFIDENCE_BY_VALUE[theirStake].emoji : null}
              />
            )}
            {shown.timeline && myMs !== null && theirMs !== null && (
              <TimeDuel
                myMs={myMs}
                theirMs={theirMs}
                limitMs={myBreakdown?.limitMs ?? theirBreakdown?.limitMs ?? Math.max(myMs, theirMs)}
                me={me}
                them={them}
              />
            )}
          </div>
        )}

        {group === 3 && (
          <div className="w-full max-w-2xl">
            <PointsBreakdown
              mine={myBreakdown}
              theirs={theirBreakdown}
              myCorrect={myCorrect}
              theirCorrect={theirCorrect}
              me={me}
              them={them}
            />
          </div>
        )}

        {group === 4 && (
          <DuelChart
            mine={minePoints}
            theirs={theirPoints}
            me={me}
            them={them}
            upTo={index + 1}
            className="duel-drop candy-panel w-full px-4 py-4"
          />
        )}
      </div>

      <div className="mt-2 text-right">
        <button type="button" onClick={onDone} className="text-xs text-muted-foreground underline hover:text-foreground">
          Passer au récapitulatif
        </button>
      </div>
    </div>
  );
}
