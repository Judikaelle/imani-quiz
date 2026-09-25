"use client";

import Link from "next/link";
import { type ReactNode, useEffect } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useCountUp } from "@/components/quiz/use-count-up";
import { avatarEmoji, avatarLabel } from "@/lib/duel/avatars";
import { playerName } from "@/lib/duel/display";
import { NAV_BACK } from "@/lib/nav/transition";
import type { DuelState } from "@/lib/duel/queries";
import type { DuelSummaryPayload } from "@/lib/duel/scoring";

const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** One figure, the viewer's on the left and the opponent's on the right. */
function StatRow({ label, mine, theirs, delayMs }: { label: string; mine: string; theirs: string; delayMs: number }) {
  return (
    <div
      className="duel-rise grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-border py-2 text-sm last:border-0"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <span className="text-right font-medium">{mine}</span>
      <span className="text-center text-xs text-muted-foreground">{label}</span>
      <span className="font-medium">{theirs}</span>
    </div>
  );
}

/**
 * Ce qu'une question a fait bouger, signe compris.
 *
 * La liste écrivait « ✓ +11 » en collant un plus devant les points bruts.
 * Depuis que la ligne porte le net, une bonne réponse engagée trop tard peut
 * coûter des points : « ✓ +-40 » aurait été le résultat du raccourci.
 */
const signeDuNet = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;

export function DuelResults({
  state,
  isHost,
  myUsername,
  opponentUsername,
  playFx,
  badge,
  footer,
}: {
  state: DuelState;
  isHost: boolean;
  myUsername: string;
  opponentUsername: string | null;
  playFx: (name: DuelSound, gain?: number) => void;
  /** Shown right under the outcome title — the Best of X match room uses this to spell out the round's outcome and the match score, so it's the first thing seen rather than something to infer from the points below. */
  badge?: ReactNode;
  /** Replaces the default "Nouveau duel" link — used by the Best of X match room to lead into the next round instead. */
  footer?: ReactNode;
}) {
  const me = playerName(myUsername);
  const them = playerName(opponentUsername);

  const empty: DuelSummaryPayload = { points: 0, correct: 0, answered: 0, bestCombo: 0, averageMs: null, fastest: 0 };
  const myTotal = (isHost ? state.summary?.host : state.summary?.guest) ?? empty;
  const theirTotal = (isHost ? state.summary?.guest : state.summary?.host) ?? empty;

  const myPoints = useCountUp(myTotal.points);
  const theirPoints = useCountUp(theirTotal.points);
  const won = myTotal.points > theirTotal.points;
  const lost = myTotal.points < theirTotal.points;

  // L'écran final avait les confettis mais aucun son : le seul moment du duel
  // qui conclut quelque chose s'ouvrait en silence.
  useEffect(() => {
    playFx(won ? "win" : lost ? "fail" : "rollup", won ? 1 : 0.7);
  }, [won, lost, playFx]);

  // Confetti only on a win, and only from a dynamic import: canvas-confetti
  // draws to its own canvas and has no business being in the bundle of a
  // screen you reach after losing.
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
            confetti({ particleCount: 90, spread: 70, origin: { x, y: 0.35 }, colors, scalar: 1.1 });
          }, delay),
        );
      };
      burst(0.5, 0);
      burst(0.2, 260);
      burst(0.8, 460);
    });
    return () => {
      cancelled = true;
      for (const t of timers) clearTimeout(t);
    };
  }, [won]);

  const outcome =
    myTotal.points > theirTotal.points ? "Victoire" : myTotal.points < theirTotal.points ? "Défaite" : "Égalité";
  const top = Math.max(myTotal.points, theirTotal.points, 1);

  // Le décor est en position: fixed avec un z-index de 0 : il se peint
  // au-dessus d'un contenu non positionné. C'est l'enveloppe de duel-play qui
  // s'en charge, une fois pour toutes — le refaire ici créerait un second
  // contexte d'empilement, dont Firefox compose la boîte à part.
  return (
    <div className="mx-auto w-full max-w-5xl px-10 py-10">
      <h1 className="ui-arrivee candy-title mb-1 text-center text-5xl sm:text-6xl" style={{ color: won ? "var(--candy-win)" : "var(--candy-p2)" }}>
        {outcome}
      </h1>
      <p className="duel-rise mb-8 text-center text-xs text-muted-foreground" style={{ animationDelay: "120ms" }}>
        {state.totalQuestions} questions · points selon la rapidité, la certitude et les séries
      </p>

      {badge && <div className="ui-arrivee mb-8 flex justify-center">{badge}</div>}

      {/* Les figures encadrent le score, comme au résumé de match et au
          projecteur : le joueur se reconnaît partout au même signe. */}
      <div className="mb-8 flex items-center justify-center gap-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <span
            className="flex size-16 items-center justify-center rounded-full border-4 text-3xl"
            style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
            title={avatarLabel(isHost ? state.hostAvatar : state.guestAvatar)}
          >
            {avatarEmoji(isHost ? state.hostAvatar : state.guestAvatar)}
          </span>
          <span className="text-xs text-muted-foreground">{me}</span>
        </div>
        <p
          className="text-5xl font-black tabular-nums"
          style={{ color: myTotal.points >= theirTotal.points ? "var(--candy-p1)" : "var(--muted-foreground)" }}
        >
          {myPoints}
        </p>
        <p className="text-xl font-black text-muted-foreground">–</p>
        <p
          className="text-5xl font-black tabular-nums"
          style={{ color: theirTotal.points >= myTotal.points ? "var(--candy-p2)" : "var(--muted-foreground)" }}
        >
          {theirPoints}
        </p>
        <div className="flex flex-col items-center gap-2">
          <span
            className="flex size-16 items-center justify-center rounded-full border-4 text-3xl"
            style={{ background: "var(--candy-p2)", borderColor: "var(--candy-p2-deep)" }}
            title={avatarLabel(isHost ? state.guestAvatar : state.hostAvatar)}
          >
            {avatarEmoji(isHost ? state.guestAvatar : state.hostAvatar)}
          </span>
          <span className="text-xs text-muted-foreground">{them}</span>
        </div>
      </div>

      <div className="mb-8 space-y-2">
        {[
          { who: me, points: myTotal.points, color: "var(--candy-p1)" },
          { who: them, points: theirTotal.points, color: "var(--candy-p2)" },
        ].map((row, i) => (
          <div key={row.who} className="flex items-center gap-3">
            <span className="w-24 shrink-0 truncate text-xs text-muted-foreground">{row.who}</span>
            <div className="h-3 flex-1 overflow-hidden rounded-full border-[3px] border-foreground/15 bg-accent">
              <div
                className="duel-bar h-full rounded-full"
                style={{ width: `${(row.points / top) * 100}%`, background: row.color, animationDelay: `${300 + i * 150}ms` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Sur un panneau, et non à même le fond : ces lignes n'ont aucune
          surface à elles, et le décor du DuelStage se lisait au travers —
          seul écran où c'était le cas, tout le reste étant posé sur une
          carte ou un panneau. */}
      <div className="candy-panel mb-8 px-6 py-3">
        <StatRow
          label="bonnes réponses"
          mine={`${myTotal.correct}/${state.totalQuestions}`}
          theirs={`${theirTotal.correct}/${state.totalQuestions}`}
          delayMs={500}
        />
        <StatRow
          label="meilleure série"
          mine={`×${myTotal.bestCombo}`}
          theirs={`×${theirTotal.bestCombo}`}
          delayMs={620}
        />
        <StatRow
          label="temps moyen"
          mine={myTotal.averageMs === null ? "—" : formatSeconds(myTotal.averageMs)}
          theirs={theirTotal.averageMs === null ? "—" : formatSeconds(theirTotal.averageMs)}
          delayMs={740}
        />
        <StatRow label="plus rapide sur" mine={`${myTotal.fastest}`} theirs={`${theirTotal.fastest}`} delayMs={860} />
      </div>

      <ul className="divide-y divide-border">
        {state.results?.map((r, i) => {
          const myCorrect = isHost ? r.hostCorrect : r.guestCorrect;
          const opponentCorrect = isHost ? r.guestCorrect : r.hostCorrect;
          const myQuestionPoints = isHost ? r.hostPoints : r.guestPoints;
          const theirQuestionPoints = isHost ? r.guestPoints : r.hostPoints;
          return (
            <li key={r.question.id} className="duel-rise py-3" style={{ animationDelay: `${900 + i * 45}ms` }}>
              <p className="mb-1 text-sm font-medium">
                {i + 1}. {r.question.question}
              </p>
              <p className="mb-1 text-xs text-muted-foreground">Réponse : {r.question.answer}</p>
              <p className="text-xs">
                <span className={myCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
                  {me} : {myCorrect === null ? "pas répondu" : myCorrect ? `✓ ${signeDuNet(myQuestionPoints)}` : "✗"}
                </span>
                {" · "}
                <span
                  className={opponentCorrect ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}
                >
                  {them} :{" "}
                  {opponentCorrect === null ? "pas répondu" : opponentCorrect ? `✓ ${signeDuNet(theirQuestionPoints)}` : "✗"}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
      {footer ?? (
        <Link href="/" transitionTypes={[NAV_BACK]} className="candy-btn mt-8 inline-block bg-card px-6 py-3 text-base">
          Nouveau duel
        </Link>
      )}
    </div>
  );
}
