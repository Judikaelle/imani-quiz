"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDuelAction, joinDuelAction, joinLatestDuelAction } from "@/app/duel/actions";
import type { ThemeWithCount } from "@/lib/quiz/queries";

const QUESTION_COUNTS = [5, 10, 15, 20];
const TIMER_OPTIONS = [10, 15, 20, 30];

export function DuelCreateJoin({ themes }: { themes: ThemeWithCount[] }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<"qcm" | "libre">("qcm");
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [theme, setTheme] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const create = (againstBot = false) => {
    setError(null);
    startTransition(async () => {
      try {
        const { id } = await createDuelAction({ count, mode, timerSeconds, theme: theme || null, againstBot });
        router.push(`/duel/${id}`);
      } catch {
        setError("Aucune question disponible pour ce thème/mode — essaie un autre réglage.");
      }
    });
  };

  // Sans code, on rejoint le dernier duel en attente — pratique tant qu'on
  // n'est que deux à jouer, à retirer si l'app s'ouvre à d'autres joueurs.
  const join = () => {
    setError(null);
    startTransition(async () => {
      const result = code.trim() ? await joinDuelAction(code) : await joinLatestDuelAction();
      if ("error" in result) {
        setError(
          result.error === "full"
            ? "Ce duel a déjà deux joueurs."
            : code.trim()
              ? "Code introuvable."
              : "Aucun duel en attente — crées-en un.",
        );
        return;
      }
      router.push(`/duel/${result.id}`);
    });
  };

  return (
    <>
      <div className="mb-6 rounded-lg border border-border p-4">
        <h2 className="mb-3 font-semibold">Créer un duel</h2>
        <div className="mb-3 grid grid-cols-2 gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Questions</span>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="rounded-md border border-border bg-transparent px-2 py-1.5"
            >
              {QUESTION_COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Mode</span>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as "qcm" | "libre")}
              className="rounded-md border border-border bg-transparent px-2 py-1.5"
            >
              <option value="qcm">QCM</option>
              <option value="libre">Texte libre</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Temps par question</span>
            <select
              value={timerSeconds}
              onChange={(e) => setTimerSeconds(Number(e.target.value))}
              className="rounded-md border border-border bg-transparent px-2 py-1.5"
            >
              {TIMER_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}s
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Thème</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="rounded-md border border-border bg-transparent px-2 py-1.5"
            >
              <option value="">Toutes les matières</option>
              {themes.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mb-3 text-xs text-muted-foreground">Tu reçois un code à partager une fois créé.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => create(false)}
            className="rounded-md bg-foreground px-3 py-1.5 text-sm font-medium text-background hover:opacity-90 disabled:opacity-50"
          >
            Créer un duel
          </button>
          {/* Le bot répond, rien de plus : de quoi voir tourner une partie
              entière sans mobiliser quelqu'un en face. */}
          <button
            type="button"
            disabled={pending}
            onClick={() => create(true)}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:border-neutral-300 disabled:opacity-50 dark:hover:border-neutral-600"
          >
            🤖 Contre le bot
          </button>
        </div>
      </div>

      <div className="mb-6 rounded-lg border border-border p-4">
        <h2 className="mb-2 font-semibold">Rejoindre un duel</h2>
        <div className="flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Code (facultatif)"
            maxLength={5}
            className="flex-1 rounded-md border border-border px-3 py-1.5 text-sm outline-none"
          />
          <button
            type="button"
            disabled={pending}
            onClick={join}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:border-neutral-300 disabled:opacity-50 dark:hover:border-neutral-600"
          >
            Rejoindre
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </>
  );
}
