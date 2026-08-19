"use client";

import { useEffect, useRef, useState } from "react";
import { DuelChart } from "@/components/quiz/duel-chart";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useCountUp, useTween } from "@/components/quiz/use-count-up";
import { playerName } from "@/lib/duel/display";
import type { DuelPointsBreakdown, DuelResultRow, DuelState } from "@/lib/duel/queries";
import {
  activeGroup,
  type RevealGroup,
  type RevealMood,
  type RevealShown,
  revealScript,
  shownAt,
  stepAt,
  stepBoundaries,
} from "@/lib/duel/reveal-script";
import { type Confidence, CONFIDENCE_OPTIONS, CONFIDENCE_RANK } from "@/lib/quiz/confidence";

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
 */
const TYPING_START_MS = 600;
const TYPING_WINDOW_MS = 6000;
const TYPING_MAX_MS_PER_CHAR = 110;
const STINGER_MS = 5000;

const STAKE = Object.fromEntries(CONFIDENCE_OPTIONS.map((o) => [o.value, o])) as Record<
  Confidence,
  (typeof CONFIDENCE_OPTIONS)[number]
>;

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const formatMultiplier = (m: number) => `×${String(m).replace(".", ",")}`;

/**
 * Ce que le jeu dit quand les deux ont deviné juste. Plusieurs formules,
 * pour que le carton ne se répète pas d'une partie à l'autre.
 */
const LUCK_LINES = [
  { title: "Cul béni", subtitle: "Deux fois au hasard, deux fois juste." },
  { title: "Sacrés veinards", subtitle: "Personne ne savait. Tout le monde a bon." },
  { title: "Cul bordé de nouilles", subtitle: "Le hasard vous doit une fière chandelle." },
];

/**
 * Tire une variante à partir d'une chaîne plutôt qu'au hasard.
 *
 * Math.random() donnerait deux formules différentes sur les deux écrans, qui
 * regardent pourtant le même carton au même instant. L'identifiant de la
 * question sert donc de graine : même question, même phrase, des deux côtés.
 */
function pickFor<T>(seed: string, options: T[]): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return options[Math.abs(h) % options.length];
}

/**
 * Turns the server's elapsed-time reading into a running clock, interpolating
 * between polls.
 *
 * The server sends a duration, not a timestamp, so the two machines' clocks
 * never have to agree — each anchors it to its own `Date.now()` on arrival
 * and counts on from there.
 */
function useSharedClock(serverElapsedMs: number | null, revealIndex: number): number {
  const [progress, setProgress] = useState(() => ({ index: revealIndex, elapsed: serverElapsedMs ?? 0 }));
  const anchor = useRef({ server: 0, local: 0, index: -1 });

  // Re-anchor on a new question, and whenever the server's reading drifts
  // from ours by more than a beat — which is how a skip, done by backdating
  // the shared start, reaches this client.
  useEffect(() => {
    if (serverElapsedMs === null) return;
    const projected = anchor.current.server + (Date.now() - anchor.current.local);
    if (anchor.current.index !== revealIndex || Math.abs(projected - serverElapsedMs) > 700) {
      anchor.current = { server: serverElapsedMs, local: Date.now(), index: revealIndex };
    }
  }, [serverElapsedMs, revealIndex]);

  useEffect(() => {
    const id = setInterval(() => {
      if (anchor.current.index < 0) return;
      setProgress({ index: anchor.current.index, elapsed: anchor.current.server + (Date.now() - anchor.current.local) });
    }, 60);
    return () => clearInterval(id);
  }, []);

  return progress.index === revealIndex ? progress.elapsed : 0;
}

/** One player's declared certainty — the heart of the reveal, so it gets the room. */
function StakeCard({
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
  const opt = stake ? STAKE[stake] : null;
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
function Bubble({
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

/** Where each player's points came from, line by line, with the two side by side. */
function PointsBreakdown({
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

/** One shared timeline rather than a bar each: further left is simply earlier. */
function TimeDuel({ myMs, theirMs, limitMs, me, them }: { myMs: number; theirMs: number; limitMs: number; me: string; them: string }) {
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

/**
 * The title card: rays turning slowly behind, a word extruded by a stack of
 * solid shadows, a ribbon slightly off-square. The joker rides along only on
 * the reversals — a claim that turned on the person who made it.
 */
function Stinger({
  title,
  subtitle,
  tone,
  joker,
  playFx,
  onTear,
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  playFx: (name: DuelSound, gain?: number) => void;
  onTear: () => void;
}) {
  const [torn, setTorn] = useState(false);

  // Mounted only while the card is up, and keyed by title upstream — so
  // mounting is the cue, and it can't fire twice for the same card.
  useEffect(() => {
    playFx("stinger");
  }, [playFx]);

  // Le retrait attend la fin de la déchirure : l'enlever du DOM au clic
  // ferait disparaître l'animation avant qu'on la voie. Le son, lui, part
  // aussitôt — c'est le geste qu'il accompagne, pas sa conséquence.
  const tear = () => {
    if (torn) return;
    setTorn(true);
    playFx("tear");
    window.setTimeout(onTear, 600);
  };

  const card = (
    <div
      className="candy-stinger relative grid place-items-center rounded-[2rem] border-4 border-foreground/15 px-10 py-8 shadow-[0_10px_0_var(--candy-shadow)]"
      style={{ ["--candy-tone" as string]: tone, background: `color-mix(in srgb, ${tone} 14%, var(--card))` }}
    >
      <div className="candy-rays" />
      <p className="candy-word text-center text-5xl sm:text-7xl">{title}</p>
      <p className="candy-ribbon mt-4 px-4 py-1.5 text-center text-base font-bold">{subtitle}</p>
      {joker && (
        <span className="candy-joker absolute -bottom-7 -right-5 text-7xl leading-none" aria-hidden="true">
          🃏
        </span>
      )}
    </div>
  );

  return (
    <div className="fixed inset-x-0 top-[18%] z-30 flex justify-center px-6">
      <button
        type="button"
        onClick={tear}
        aria-label={`${title} — cliquer pour décoller`}
        className={`duel-stinger candy-tear ${torn ? "is-torn" : ""}`}
      >
        {/* La carte est rendue trois fois : une pour la place qu'elle occupe,
            deux copies découpées en dents de scie qui se séparent au clic. */}
        <span className={torn ? "invisible" : "block"}>{card}</span>
        <span className="candy-tear__half candy-tear__half--left" aria-hidden="true">
          {card}
        </span>
        <span className="candy-tear__half candy-tear__half--right" aria-hidden="true">
          {card}
        </span>
      </button>
    </div>
  );
}

/** The two totals, big and in each player's colour, ticking up as points land. */
function ScoreBoard({
  mine,
  theirs,
  me,
  them,
  gainedMine,
  gainedTheirs,
  showGains,
}: {
  mine: number;
  theirs: number;
  me: string;
  them: string;
  gainedMine: number;
  gainedTheirs: number;
  showGains: boolean;
}) {
  const myScore = useTween(mine);
  const theirScore = useTween(theirs);

  const side = (label: string, value: number, gained: number, color: string, align: "left" | "right") => (
    <div className={`flex-1 ${align === "right" ? "text-right" : ""}`}>
      <p className="text-[0.7rem] font-black uppercase tracking-[0.2em]" style={{ color }}>
        {label}
      </p>
      <p className="relative inline-block">
        <span className="candy-title text-5xl tabular-nums sm:text-6xl" style={{ color }}>
          {value}
        </span>
        {showGains && gained > 0 && (
          <span
            className={`duel-gain absolute -top-1 ${align === "right" ? "-left-11" : "-right-11"} text-xl font-black`}
            style={{ color: "var(--candy-win)" }}
          >
            +{gained}
          </span>
        )}
      </p>
    </div>
  );

  return (
    <div className="flex items-end gap-3">
      {side(me, myScore, gainedMine, "var(--candy-p1)", "left")}
      <span className="pb-3 text-xl font-black text-muted-foreground">·</span>
      {side(them, theirScore, gainedTheirs, "var(--candy-p2)", "right")}
    </div>
  );
}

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
function RecapRail({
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
          {myStake ? STAKE[myStake].emoji : "—"} · {theirStake ? STAKE[theirStake].emoji : "—"}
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

/** Holds the reveal back until someone asks for it. */
function RevealGate({ total, onStart, onDone }: { total: number; onStart: () => void; onDone: () => void }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="duel-rise text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">Duel terminé</p>
      <h1 className="duel-slam candy-title my-3 text-6xl" style={{ color: "var(--candy-gold)" }}>
        {total} questions
      </h1>
      <p className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "200ms" }}>
        Vous n&apos;avez rien vu de la partie. Ni les réponses, ni les points.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="duel-boing candy-btn px-10 py-4 text-xl text-white"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        Lancer le reveal
      </button>
      <button type="button" onClick={onDone} className="mt-6 text-xs text-muted-foreground underline hover:text-foreground">
        Aller directement au récapitulatif
      </button>
    </div>
  );
}

/** Colour and background the script's mood asks for. */
const MOOD: Record<RevealMood, { tone: string; wash: string }> = {
  normal: { tone: "var(--candy-gold)", wash: "transparent" },
  muted: { tone: "var(--muted-foreground)", wash: "transparent" },
  duel: { tone: "var(--candy-p1)", wash: "color-mix(in srgb, var(--candy-p1) 7%, transparent)" },
  fall: { tone: "var(--candy-lose)", wash: "color-mix(in srgb, var(--candy-lose) 8%, transparent)" },
  luck: { tone: "var(--candy-win)", wash: "color-mix(in srgb, var(--candy-win) 8%, transparent)" },
  swing: { tone: "var(--candy-magic)", wash: "color-mix(in srgb, var(--candy-magic) 9%, transparent)" },
};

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

  const headline = titleFor(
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
    headline !== null &&
    elapsedMs >= bounds[script.stingerAfter + 1] &&
    elapsedMs < bounds[script.stingerAfter + 1] + STINGER_MS &&
    tornCard !== headline?.title;

  // In the pari-perdu script one card stands alone; it grows while it does.
  const spotlitMine = script.id === "pari-perdu" && shown.stakeA && !shown.stakeB;
  const spotlitTheirs = script.id === "pari-perdu" && shown.stakeB && !shown.stakeA;

  const group = activeGroup(shown);

  return (
    <div
      className="mx-auto flex h-[calc(100dvh-5rem)] max-w-2xl flex-col overflow-hidden px-6 py-4 transition-colors duration-700"
      style={{ background: mood.wash }}
    >
      {stingerOpen && headline && (
        <Stinger
          key={headline.title}
          title={headline.title}
          subtitle={headline.subtitle}
          tone={headline.tone}
          joker={headline.joker}
          playFx={playFx}
          onTear={() => setTornCard(headline.title)}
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
          <div className="w-full max-w-md space-y-2.5">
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
                stakeEmoji={shown.stakeA && myStake ? STAKE[myStake].emoji : null}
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
                stakeEmoji={shown.stakeB && theirStake ? STAKE[theirStake].emoji : null}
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
          <div className="w-full max-w-md">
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

/**
 * The headline for a script, if it earns one.
 *
 * `joker` marks the reversals — a claim that turned on the person who made
 * it. It's the only place the card gets the emblem, which is what keeps the
 * emblem meaning something.
 */
function titleFor(
  id: string,
  me: string,
  them: string,
  mineOk: boolean | null,
  theirsOk: boolean | null,
  myMs: number | null,
  theirMs: number | null,
  afterMine: number,
  afterTheirs: number,
  myRank: number,
  theirRank: number,
  seed: string,
): { title: string; subtitle: string; tone: string; joker: boolean } | null {
  const gap = myMs !== null && theirMs !== null ? Math.abs(myMs - theirMs) : null;

  switch (id) {
    case "desert":
      return { title: "Personne", subtitle: "Ni l'un ni l'autre. On passe.", tone: "var(--muted-foreground)", joker: false };
    case "double-faute":
      return { title: "Double faute", subtitle: "Sûrs de vous. Tous les deux à côté.", tone: "var(--candy-lose)", joker: true };
    case "aucun-ne-cede":
      return {
        title: "Aucun ne cède",
        subtitle: gap !== null ? `${formatSeconds(gap)} pour départager.` : "Le chrono tranche.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    case "extremes": {
      if (mineOk === theirsOk) {
        return mineOk
          ? { title: "Même résultat", subtitle: "L'un savait. L'autre a deviné.", tone: "var(--candy-p1)", joker: false }
          : { title: "Personne", subtitle: "Ni celui qui doutait, ni celui qui savait.", tone: "var(--muted-foreground)", joker: false };
      }
      // Celui qui doutait a-t-il eu raison ? C'est le retournement le plus net
      // du jeu, et le seul autre à mériter le joker.
      const iDoubted = myRank < theirRank;
      const doubterWon = iDoubted ? mineOk === true : theirsOk === true;
      return doubterWon
        ? { title: "Humiliation", subtitle: "Le doute avait raison contre la certitude.", tone: "var(--candy-magic)", joker: true }
        : { title: "Sans trembler", subtitle: "Annoncé les yeux fermés, et tenu.", tone: "var(--candy-win)", joker: false };
    }
    case "pari-perdu": {
      const loser = mineOk === false ? me : them;
      return { title: "Pari perdu", subtitle: `${loser} l'annonçait. Raté.`, tone: "var(--candy-lose)", joker: true };
    }
    case "la-chatte": {
      const line = pickFor(seed, LUCK_LINES);
      return { ...line, tone: "var(--candy-win)", joker: true };
    }
    case "meme-mise": {
      const opt = CONFIDENCE_OPTIONS[myRank];
      return {
        title: "Même mise",
        subtitle: opt ? `${opt.emoji} ${opt.label}, pour les deux.` : "Les deux annoncent pareil.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    }
    case "photo-finish":
      return {
        title: "Photo-finish",
        subtitle: gap !== null ? `${formatSeconds(gap)} d'écart. Rien ne les sépare.` : "Rien ne les sépare.",
        tone: "var(--candy-p1)",
        joker: false,
      };
    case "depassement": {
      const ahead = afterMine > afterTheirs ? me : them;
      const margin = Math.abs(afterMine - afterTheirs);
      return {
        title: `${ahead} passe devant`,
        subtitle: `${margin} point${margin > 1 ? "s" : ""} d'avance.`,
        tone: "var(--candy-magic)",
        joker: false,
      };
    }
    case "verdict": {
      if (afterMine === afterTheirs) return { title: "Égalité", subtitle: "Tout est à refaire.", tone: "var(--candy-gold)", joker: false };
      const winner = afterMine > afterTheirs ? me : them;
      const margin = Math.abs(afterMine - afterTheirs);
      return {
        title: `${winner} l'emporte`,
        subtitle: `${margin} point${margin > 1 ? "s" : ""} d'écart.`,
        tone: "var(--candy-gold)",
        joker: false,
      };
    }
    default:
      return null;
  }
}
