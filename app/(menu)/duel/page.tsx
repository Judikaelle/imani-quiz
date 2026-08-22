import { ViewTransition } from "react";
import Link from "next/link";
import { DuelCreatePanel, DuelJoinPanel } from "@/components/quiz/duel-create-join";
import { HistoryTrend } from "@/components/quiz/history-trend";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelHistory } from "@/lib/duel/history";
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
      {/* Les onglets Créer/Rejoindre/Historique ont disparu : sur un écran
          large les trois tiennent côte à côte, et les faire alterner n'était
          qu'une contrainte de la colonne étroite qu'on vient de quitter. */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <Link href="/" transitionTypes={[NAV_BACK]} className="text-xs text-muted-foreground hover:text-foreground">
            ← Menu
          </Link>
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-p1)" }}>
            Duel
          </h1>
          <p className="text-sm text-muted-foreground">Réponds aux mêmes questions qu&apos;un adversaire, en direct.</p>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <DuelCreatePanel themes={duelThemes} />

          <div className="flex flex-col gap-6">
            <DuelJoinPanel />

            {/* Cinq lignes, pas davantage : la liste complète poussait l'écran
                de configuration à défiler indéfiniment, alors qu'on vient ici
                pour lancer une partie. Tout est sur l'écran de statistiques. */}
            <div className="candy-panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-black">Derniers duels</h2>
                {history.length > 0 && (
                  <Link href="/duel/stats" transitionTypes={[NAV_FORWARD]} className="text-xs text-muted-foreground hover:text-foreground">
                    {wins}V · {losses}D{draws > 0 ? ` · ${draws}N` : ""} →
                  </Link>
                )}
              </div>
              {history.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun duel terminé pour l&apos;instant.</p>
              ) : (
                <>
                  <HistoryTrend results={[...results].reverse()} className="mb-4" />
                  <ul className="divide-y divide-border">
                    {history.slice(0, 5).map((h) => (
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
                  <Link
                    href="/duel/stats"
                    transitionTypes={[NAV_FORWARD]}
                    className="mt-3 inline-block text-xs text-muted-foreground hover:text-foreground"
                  >
                    Tout l&apos;historique et les statistiques →
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
