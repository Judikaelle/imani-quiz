import { ViewTransition } from "react";
import Link from "next/link";
import { DuelCreatePanel, DuelJoinPanel } from "@/components/quiz/duel-create-join";
import { HistoryTrend } from "@/components/quiz/history-trend";
import { ScreenTabs } from "@/components/quiz/screen-tabs";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelHistory } from "@/lib/duel/queries";
import { NAV_BACK, NAV_FORWARD, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function DuelConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  // Demo sessions never read quiz_question/document — even the theme list,
  // which is real Hyphe content, however innocuous. See lib/duel/demo-questions.ts.
  const isDemo = isDemoUsername(username);
  const [allThemes, history] = await Promise.all([
    isDemo ? Promise.resolve([]) : listQuizThemes(),
    listDuelHistory(username),
  ]);
  // Only the cg-* pool is synced identically across both accounts' databases
  // — the same restriction createDuel relies on, so this dropdown never
  // offers a theme the opponent can't actually be quizzed on.
  const duelThemes = allThemes.filter((t) => t.slug.startsWith("cg-"));

  const results: ("win" | "loss" | "draw")[] = history.map((h) =>
    h.myScore > h.opponentScore ? "win" : h.myScore < h.opponentScore ? "loss" : "draw",
  );
  const wins = results.filter((r) => r === "win").length;
  const losses = results.filter((r) => r === "loss").length;
  const draws = results.length - wins - losses;

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto flex h-dvh max-w-md flex-col px-6 py-6">
        <Link href="/" transitionTypes={[NAV_BACK]} className="mb-4 inline-block text-xs text-muted-foreground hover:text-foreground">
          ← Menu
        </Link>
        <h1 className="candy-title mb-2 text-5xl sm:text-6xl" style={{ color: "var(--candy-p1)" }}>
          Duel
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">Réponds aux mêmes questions qu&apos;un adversaire, en direct.</p>

        <ScreenTabs
          tabs={[
            { id: "create", label: "Créer", content: <DuelCreatePanel themes={duelThemes} /> },
            { id: "join", label: "Rejoindre", content: <DuelJoinPanel /> },
            {
              id: "history",
              label: "Historique",
              content:
                history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun duel terminé pour l&apos;instant.</p>
                ) : (
                  <div className="candy-panel p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-black">Historique</h2>
                      <Link href="/duel/stats" transitionTypes={[NAV_FORWARD]} className="text-xs text-muted-foreground hover:text-foreground">
                        {wins}V · {losses}D{draws > 0 ? ` · ${draws}N` : ""} →
                      </Link>
                    </div>
                    <HistoryTrend results={[...results].reverse()} className="mb-4" />
                    <ul className="divide-y divide-border">
                      {history.map((h) => (
                        <li key={h.id} className="py-2">
                          <Link href={`/duel/${h.id}`} transitionTypes={[NAV_FORWARD]} className="flex items-center justify-between text-sm hover:opacity-70">
                            <span>{h.opponent ?? "Adversaire inconnu"}</span>
                            <span className="text-muted-foreground">
                              {h.myScore}–{h.opponentScore} · {new Date(h.createdAt).toLocaleDateString("fr-FR")}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
            },
          ]}
        />
      </div>
    </ViewTransition>
  );
}
