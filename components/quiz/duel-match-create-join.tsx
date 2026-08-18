"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelMatchAction, joinDuelMatchAction } from "@/app/duel/match/actions";
import { MATCH_ROUND_COUNTS, MATCH_ROUND_QUESTION_COUNTS, roundsToWin } from "@/lib/duel/match-format";

const TIMER_OPTIONS = [10, 15, 20, 30];

const selectClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

// Split into two panels — see the equivalent comment in duel-create-join.tsx.
// No theme selection here at all: themes are drawn at random server-side and
// deliberately never shown to whoever is creating the Playoff (or anyone
// else) before a round actually starts — see lib/duel/match.ts.

export function DuelMatchCreatePanel() {
  const router = useRouter();
  const [maxRounds, setMaxRounds] = useState(3);
  const [roundQuestions, setRoundQuestions] = useState(5);
  const [mode, setMode] = useState<"qcm" | "libre">("qcm");
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const create = (againstBot = false) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createDuelMatchAction({ maxRounds, roundQuestions, mode, timerSeconds, againstBot });
        router.push(`/duel/match/${id}`);
      } catch {
        setError("Aucune question disponible — essaie un autre réglage.");
      }
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-3 font-black">Créer un Playoff</h2>

      <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Manches</span>
          <select value={maxRounds} onChange={(e) => setMaxRounds(Number(e.target.value))} className={selectClass}>
            {MATCH_ROUND_COUNTS.map((n) => (
              <option key={n} value={n}>
                BO{n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Questions par manche</span>
          <select value={roundQuestions} onChange={(e) => setRoundQuestions(Number(e.target.value))} className={selectClass}>
            {MATCH_ROUND_QUESTION_COUNTS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Mode</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as "qcm" | "libre")} className={selectClass}>
            <option value="qcm">QCM</option>
            <option value="libre">Texte libre</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Temps par question</span>
          <select value={timerSeconds} onChange={(e) => setTimerSeconds(Number(e.target.value))} className={selectClass}>
            {TIMER_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}s
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mb-3 text-xs text-muted-foreground">
        Premier à {roundsToWin(maxRounds)} manches gagnées. Thème de chaque manche tiré au hasard, révélé seulement
        au début de celle-ci — même toi, tu ne le sais pas à l&apos;avance.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => create(false)}
          className="candy-btn px-4 py-2.5 text-sm text-white disabled:opacity-50"
          style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
        >
          Créer le Playoff
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => create(true)}
          className="candy-btn bg-card px-4 py-2.5 text-sm disabled:opacity-50"
        >
          🤖 Contre le bot
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}

export function DuelMatchJoinPanel() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const join = () => {
    if (!code.trim()) {
      setError("Entre le code du Playoff.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await joinDuelMatchAction(code);
      if ("error" in result) {
        setError(result.error === "full" ? "Ce Playoff a déjà deux joueurs." : "Code introuvable.");
        return;
      }
      router.push(`/duel/match/${result.id}`);
    });
  };

  return (
    <div className="candy-panel p-5">
      <h2 className="mb-2 font-black">Rejoindre un Playoff</h2>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code du Playoff"
          maxLength={5}
          className={`${selectClass} flex-1 tracking-[0.2em]`}
        />
        <button
          type="button"
          disabled={pending}
          onClick={join}
          className="candy-btn bg-card px-4 py-2.5 text-sm disabled:opacity-50"
        >
          Rejoindre
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </div>
  );
}
