"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelMatchAction, joinDuelMatchAction } from "@/app/duel/match/actions";
import { type DuelMatchFormat, MATCH_FORMATS, MATCH_FORMAT_LABEL, MATCH_MAX_ROUNDS } from "@/lib/duel/match-format";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const TIMER_OPTIONS = [10, 15, 20, 30];

const selectClass =
  "rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-sm font-semibold outline-none transition focus:border-foreground/35";

/** Fisher-Yates, duplicated rather than imported — same reason as duel-play.tsx's own copy: lib/quiz/queries.ts pulls in the db layer, which has no business in a client bundle. */
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** n distinct-when-possible theme slugs, reusing as many of `keep`'s existing picks as still fit. */
function randomThemes(n: number, pool: ThemeWithCount[], keep: string[] = []): string[] {
  const slugs = pool.map((t) => t.slug);
  if (slugs.length === 0) return Array.from({ length: n }, () => "");
  const kept = keep.slice(0, n);
  const remaining = n - kept.length;
  if (remaining <= 0) return kept;
  const fresh = shuffle(slugs);
  const picked: string[] = [];
  for (let i = 0; i < remaining; i++) picked.push(fresh[i % fresh.length]);
  return [...kept, ...picked];
}

export function DuelMatchCreateJoin({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [format, setFormat] = useState<DuelMatchFormat>("bo3");
  const [roundThemes, setRoundThemes] = useState<string[]>(() => randomThemes(MATCH_MAX_ROUNDS.bo3, themes));
  const [mode, setMode] = useState<"qcm" | "libre">("qcm");
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const changeFormat = (f: DuelMatchFormat) => {
    setFormat(f);
    setRoundThemes((prev) => randomThemes(MATCH_MAX_ROUNDS[f], themes, prev));
  };

  const shuffleThemes = () => setRoundThemes(randomThemes(MATCH_MAX_ROUNDS[format], themes));

  const create = (againstBot = false) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createDuelMatchAction({
          format,
          themes: roundThemes.map((t) => t || null),
          mode,
          timerSeconds,
          againstBot,
        });
        router.push(`/duel/match/${id}`);
      } catch {
        setError("Aucune question disponible pour un des thèmes choisis — essaie un autre réglage.");
      }
    });
  };

  const join = () => {
    if (!code.trim()) {
      setError("Entre le code du match.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await joinDuelMatchAction(code);
      if ("error" in result) {
        setError(result.error === "full" ? "Ce match a déjà deux joueurs." : "Code introuvable.");
        return;
      }
      router.push(`/duel/match/${result.id}`);
    });
  };

  return (
    <>
      <div className="candy-panel mb-6 p-5">
        <h2 className="mb-3 font-black">Créer un Best of X</h2>

        <div className="mb-3 flex gap-2">
          {MATCH_FORMATS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => changeFormat(f)}
              className={`candy-btn flex-1 px-3 py-2 text-sm ${format === f ? "text-white" : "bg-card"}`}
              style={format === f ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" } : undefined}
            >
              {MATCH_FORMAT_LABEL[f]}
            </button>
          ))}
        </div>

        <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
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

        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Thème de chaque manche</span>
            <button type="button" onClick={shuffleThemes} className="text-xs underline">
              🎲 Mélanger
            </button>
          </div>
          <div className="space-y-1.5">
            {roundThemes.map((t, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="w-16 shrink-0 text-xs text-muted-foreground">Manche {i + 1}</span>
                <select
                  value={t}
                  onChange={(e) => setRoundThemes((prev) => prev.map((v, j) => (j === i ? e.target.value : v)))}
                  className={`${selectClass} flex-1`}
                >
                  <option value="">Culture générale (mixte)</option>
                  {themes.map((th) => (
                    <option key={th.slug} value={th.slug}>
                      {th.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <p className="mb-3 text-xs text-muted-foreground">
          {MATCH_MAX_ROUNDS[format]} manches maximum, 5 questions chacune — premier à{" "}
          {Math.ceil((MATCH_MAX_ROUNDS[format] + 1) / 2)} manches gagnées.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => create(false)}
            className="candy-btn px-4 py-2.5 text-sm text-white disabled:opacity-50"
            style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
          >
            Créer le match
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

      <div className="candy-panel mb-6 p-5">
        <h2 className="mb-2 font-black">Rejoindre un Best of X</h2>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code du match"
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
      </div>
    </>
  );
}
