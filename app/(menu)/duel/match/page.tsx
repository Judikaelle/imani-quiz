import Link from "next/link";
import { DuelMatchCreatePanel, DuelMatchJoinPanel } from "@/components/quiz/duel-match-create-join";
import { DuelStage } from "@/components/quiz/duel-stage";
import { HistoryTrend } from "@/components/quiz/history-trend";
import { ScreenTabs } from "@/components/quiz/screen-tabs";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelMatchHistory } from "@/lib/duel/match";
import { playoffLabel } from "@/lib/duel/match-format";

export default async function DuelMatchConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const matchHistory = await listDuelMatchHistory(username);
  const results: ("win" | "loss" | "draw")[] = matchHistory.map((m) =>
    m.myWins > m.opponentWins ? "win" : m.myWins < m.opponentWins ? "loss" : "draw",
  );

  return (
    <>
      <DuelStage />
      <div className="relative z-10 mx-auto flex h-dvh max-w-md flex-col px-6 py-6">
        <Link href="/" className="mb-4 inline-block text-xs text-muted-foreground hover:text-foreground">
          ← Menu
        </Link>
        <h1 className="candy-title mb-2 text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
          Playoff
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">Plusieurs manches, un thème mystère à chaque fois.</p>

        <ScreenTabs
          accent="var(--candy-magic)"
          tabs={[
            { id: "create", label: "Créer", content: <DuelMatchCreatePanel /> },
            { id: "join", label: "Rejoindre", content: <DuelMatchJoinPanel /> },
            {
              id: "history",
              label: "Historique",
              content:
                matchHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun Playoff terminé pour l&apos;instant.</p>
                ) : (
                  <div className="candy-panel p-5">
                    <h2 className="mb-3 font-black">Historique</h2>
                    <HistoryTrend results={[...results].reverse()} className="mb-4" />
                    <ul className="divide-y divide-border">
                      {matchHistory.map((m) => (
                        <li key={m.id} className="py-2">
                          <Link href={`/duel/match/${m.id}`} className="flex items-center justify-between text-sm hover:opacity-70">
                            <span>
                              {m.opponent ?? "Adversaire inconnu"}{" "}
                              <span className="text-xs text-muted-foreground">{playoffLabel(m.maxRounds)}</span>
                            </span>
                            <span className="text-muted-foreground">
                              {m.myWins}–{m.opponentWins} · {new Date(m.createdAt).toLocaleDateString("fr-FR")}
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
    </>
  );
}
