"use client";

import { useState } from "react";
import { DuelMatchSummary } from "@/components/quiz/duel-match-summary";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import type { DuelMatchRoundInfo, DuelMatchState } from "@/lib/duel/match";
import { deroulerMatch, type IssueSimulee } from "@/lib/debug/simulateur-match";
import { MATCH_ROUND_COUNTS, roundsToWin } from "@/lib/duel/match-format";

/**
 * Un match dont on décide l'issue manche par manche.
 *
 * Le résumé de fin de match ne s'atteint qu'en jouant trois manches
 * complètes — soit une dizaine de minutes pour vérifier une ligne de verdict.
 * C'est là qu'un BO3 gagné une manche à zéro s'était affiché « Match nul »,
 * et il a fallu le rejouer pour le constater.
 *
 * Le verdict vient de `deciderIssueDuMatch`, celui du serveur, et l'écran est
 * le vrai résumé : une copie dériverait sans qu'on le voie.
 */
type Issue = IssueSimulee;

// « non jouée » arrête le match là : c'est ce qui rend l'état « match en
// cours » atteignable — voir deroulerMatch.
const CYCLE: Issue[] = ["moi", "adversaire", "nul", "non-jouee"];
const LABEL: Record<Issue, string> = { moi: "je gagne", adversaire: "l'autre gagne", nul: "manche nulle", "non-jouee": "pas encore jouée" };
const TON: Record<Issue, string> = {
  moi: "var(--candy-win)",
  adversaire: "var(--candy-lose)",
  nul: "var(--muted-foreground)",
  "non-jouee": "var(--border)",
};

export function MatchSimulator() {
  const [maxRounds, setMaxRounds] = useState(3);
  const [issues, setIssues] = useState<Issue[]>(["moi", "nul", "adversaire"]);
  const playFx = useDuelSounds(false, 0);

  // Le match s'arrête comme sur le serveur : au premier verdict, ou à la
  // première manche pas encore jouée.
  const { jouees: manches, verdict: matchWinner } = deroulerMatch(issues, maxRounds);
  const hostWins = manches.filter((i) => i === "moi").length;
  const guestWins = manches.filter((i) => i === "adversaire").length;

  const rounds: DuelMatchRoundInfo[] = manches.map((issue, i) => ({
    round: i + 1,
    theme: null,
    sessionId: `debug-${i}`,
    status: "finished",
    hostPoints: issue === "moi" ? 42 : issue === "nul" ? 30 : 18,
    guestPoints: issue === "adversaire" ? 42 : issue === "nul" ? 30 : 18,
    winner: issue === "moi" ? "host" : issue === "adversaire" ? "guest" : "draw",
    hostCorrect: issue === "moi" ? 4 : 3,
    guestCorrect: issue === "adversaire" ? 4 : 3,
    hostBestCombo: 2,
    guestBestCombo: 2,
    questionCount: 5,
  }));

  const state: DuelMatchState = {
    id: "debug",
    code: "DEBUG1",
    hostUsername: "pierre",
    guestUsername: "tony",
    status: matchWinner ? "finished" : "playing",
    mode: "qcm",
    timerSeconds: 15,
    roundsToWin: roundsToWin(maxRounds),
    maxRounds,
    hostWins,
    guestWins,
    matchWinner,
    hostAvatar: "renard",
    guestAvatar: "poulpe",
    rounds,
    activeRound: Math.max(1, manches.length),
  };

  const puce = "candy-btn px-4 py-2 text-sm";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {MATCH_ROUND_COUNTS.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => {
              setMaxRounds(n);
              setIssues((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? "moi"));
            }}
            className={puce}
            style={maxRounds === n ? actif : inactif}
          >
            BO{n}
          </button>
        ))}
        <span className="self-center text-xs text-muted-foreground">
          premier à {roundsToWin(maxRounds)} manches · verdict : {matchWinner ?? "match en cours"}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {issues.slice(0, maxRounds).map((issue, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: une manche n'a d'identité que son rang
            key={i}
            type="button"
            onClick={() =>
              setIssues((prev) => {
                const suite = [...prev];
                suite[i] = CYCLE[(CYCLE.indexOf(prev[i]) + 1) % CYCLE.length];
                return suite;
              })
            }
            className="candy-btn px-4 py-2 text-xs"
            style={{
              background: "var(--card)",
              borderColor: TON[issue],
              color: TON[issue],
              // Au-delà du verdict ou d'une manche pas jouée, le serveur ne
              // la créerait pas : on la garde réglable, mais on la dit hors jeu.
              opacity: i < manches.length ? 1 : 0.45,
            }}
          >
            Manche {i + 1} — {i < manches.length ? LABEL[issue] : "hors du match"}
          </button>
        ))}
      </div>

      {/* Le vrai résumé, monté avec cet état. `transform` en fait le bloc
          conteneur de ses descendants en position fixe, comme pour le
          projecteur : sans lui, ses stickers flotteraient par-dessus la page. */}
      <div className="overflow-hidden rounded-2xl border-[3px] border-border" style={{ transform: "translate(0)" }}>
        <DuelMatchSummary
          key={`${maxRounds}-${manches.join("")}`}
          state={state}
          isHost
          myUsername="pierre"
          opponentUsername="tony"
          themeNames={new Map()}
          playFx={playFx}
        />
      </div>
    </div>
  );
}
