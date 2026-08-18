import Link from "next/link";
import { DuelCreateJoin } from "@/components/quiz/duel-create-join";
import { DuelStage } from "@/components/quiz/duel-stage";
import { MenuMusic } from "@/components/quiz/menu-music";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelHistory } from "@/lib/duel/queries";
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

  const wins = history.filter((h) => h.myScore > h.opponentScore).length;
  const losses = history.filter((h) => h.myScore < h.opponentScore).length;
  const draws = history.length - wins - losses;

  return (
    <>
      <DuelStage />
      <MenuMusic />
      <div className="relative z-10 mx-auto max-w-md px-6 py-10">
        <Link href="/" className="mb-4 inline-block text-xs text-muted-foreground hover:text-foreground">
          ← Menu
        </Link>
        <h1 className="candy-title mb-2 text-5xl sm:text-6xl" style={{ color: "var(--candy-p1)" }}>
          Duel
        </h1>
        <p className="mb-8 text-sm text-muted-foreground">Réponds aux mêmes questions qu&apos;un adversaire, en direct.</p>

        <DuelCreateJoin themes={duelThemes} />

        {history.length > 0 && (
          <div className="candy-panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-black">Historique</h2>
              <Link href="/duel/stats" className="text-xs text-muted-foreground hover:text-foreground">
                {wins}V · {losses}D{draws > 0 ? ` · ${draws}N` : ""} →
              </Link>
            </div>
            <ul className="divide-y divide-border">
              {history.map((h) => (
                <li key={h.id} className="py-2">
                  <Link href={`/duel/${h.id}`} className="flex items-center justify-between text-sm hover:opacity-70">
                    <span>{h.opponent ?? "Adversaire inconnu"}</span>
                    <span className="text-muted-foreground">
                      {h.myScore}–{h.opponentScore} · {new Date(h.createdAt).toLocaleDateString("fr-FR")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
