"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { useCountUp } from "@/components/quiz/use-count-up";
import { playerName } from "@/lib/duel/display";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import { avatarEmoji, avatarLabel } from "@/lib/duel/avatars";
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
  const myAvatar = isHost ? state.hostAvatar : state.guestAvatar;
  const theirAvatar = isHost ? state.guestAvatar : state.hostAvatar;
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
        {playoffLabel(state.maxRounds)} · {me} contre {them}
      </p>
      <h1
        className="ui-arrivee candy-title mb-1 text-center text-5xl sm:text-6xl"
        style={{ color: won ? "var(--candy-win)" : "var(--candy-p2)" }}
      >
        {outcome}
      </h1>
      <p className="duel-rise mb-8 text-center text-xs text-muted-foreground" style={{ animationDelay: "120ms" }}>
        {state.rounds.filter((r) => r.status === "finished" || r.status === "abandoned").length} manches jouées
      </p>

      {/* Les figures encadrent le score : c'est ce qui rend la ligne lisible
          d'un coup d'œil, plutôt que deux nombres et deux prénoms en petit. */}
      <div className="mb-8 flex items-center justify-center gap-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <span
            className="flex size-20 items-center justify-center rounded-full border-4 text-4xl"
            style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
            title={avatarLabel(myAvatar)}
          >
            {avatarEmoji(myAvatar)}
          </span>
          <span className="text-sm font-black">{me}</span>
        </div>
        <p
          className="text-6xl font-black tabular-nums"
          style={{ color: myWins >= theirWins ? "var(--candy-p1)" : "var(--muted-foreground)" }}
        >
          {myWinsCount}
        </p>
        <p className="text-2xl font-black text-muted-foreground">–</p>
        <p
          className="text-6xl font-black tabular-nums"
          style={{ color: theirWins >= myWins ? "var(--candy-p2)" : "var(--muted-foreground)" }}
        >
          {theirWinsCount}
        </p>
        <div className="flex flex-col items-center gap-2" style={{ opacity: theirWins >= myWins ? 1 : 0.6 }}>
          <span
            className="flex size-20 items-center justify-center rounded-full border-4 text-4xl"
            style={{ background: "var(--candy-p2)", borderColor: "var(--candy-p2-deep)" }}
            title={avatarLabel(theirAvatar)}
          >
            {avatarEmoji(theirAvatar)}
          </span>
          <span className="text-sm font-black">{them}</span>
        </div>
      </div>

      {/* Une carte par manche plutôt qu'une ligne de liste : la largeur
          permet de les aligner, et la grille se replie d'elle-même sur les
          formats les plus longs, où sept manches font sept lignes. */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.rounds
          .filter((r) => r.sessionId)
          .map((r) => {
            const mineWon = r.winner === (isHost ? "host" : "guest");
            const theirsWon = r.winner !== null && r.winner !== "draw" && !mineWon;
            const myPoints = isHost ? r.hostPoints : r.guestPoints;
            const theirPoints = isHost ? r.guestPoints : r.hostPoints;
            const myCorrect = isHost ? r.hostCorrect : r.guestCorrect;
            const myBestCombo = isHost ? r.hostBestCombo : r.guestBestCombo;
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
                  <span className="truncate text-sm font-black">
                    {r.theme ? libelleDesMatieres(r.theme, (s) => themeNames.get(s)) : "Culture générale"}
                  </span>
                  {/* Qui a pris la manche, nommé plutôt que déduit de la
                      couleur du liseré. */}
                  {r.winner && (
                    <span className="ml-auto shrink-0 text-[0.7rem] font-black" style={{ color: tone }}>
                      {r.winner === "draw" ? "Nul" : mineWon ? me : them}
                    </span>
                  )}
                </div>
                {r.status === "abandoned" ? (
                  <p className="text-sm text-muted-foreground">Manche abandonnée</p>
                ) : (
                  <>
                    <p className="flex items-baseline gap-2">
                      <span className="text-3xl font-black tabular-nums" style={{ color: mineWon ? "var(--candy-p1)" : "var(--muted-foreground)" }}>
                        {myPoints ?? "—"}
                      </span>
                      <span className="text-lg font-black text-muted-foreground">
                        – {theirPoints ?? "—"}
                      </span>
                    </p>
                    {/* Sans cette ligne la carte se réduisait à deux nombres,
                        et ne disait rien de la manche. */}
                    {myCorrect !== null && r.questionCount !== null && (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {myCorrect} bonne{myCorrect > 1 ? "s" : ""} réponse{myCorrect > 1 ? "s" : ""} sur {r.questionCount}
                        {myBestCombo && myBestCombo > 1 ? ` · meilleure série ×${myBestCombo}` : ""}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/duel/match"
          transitionTypes={[NAV_BACK]}
          className="candy-btn px-6 py-3 text-base text-white"
          style={{ background: "var(--candy-magic)", borderColor: "var(--candy-p1-deep)" }}
        >
          Rejouer des Playoffs
        </Link>
        <Link href="/" transitionTypes={[NAV_BACK]} className="candy-btn bg-card px-6 py-3 text-base">
          Retour au menu
        </Link>
      </div>
    </div>
  );
}
