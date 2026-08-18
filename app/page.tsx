import Link from "next/link";
import { DuelCreateJoin } from "@/components/quiz/duel-create-join";
import { DuelMatchCreateJoin } from "@/components/quiz/duel-match-create-join";
import { DuelStage } from "@/components/quiz/duel-stage";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelHistory } from "@/lib/duel/queries";
import { listDuelMatchHistory } from "@/lib/duel/match";
import { MATCH_FORMAT_LABEL } from "@/lib/duel/match-format";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function DuelHomePage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  // Demo sessions never read quiz_question/document — even the theme list,
  // which is real Hyphe content, however innocuous. They get one unthemed
  // pool instead (see lib/duel/demo-questions.ts), so an empty theme list
  // here is exactly right: both create-join forms already degrade to a
  // single "Toutes les matières" option with no theme select needed.
  const isDemo = isDemoUsername(username);
  const [allThemes, history, matchHistory] = await Promise.all([
    isDemo ? Promise.resolve([]) : listQuizThemes(),
    listDuelHistory(username),
    listDuelMatchHistory(username),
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
      <div className="relative z-10 mx-auto max-w-md px-6 py-10">
        <h1 className="mb-2 text-2xl font-semibold tracking-tight">Tricky Quiz</h1>
        <p className="mb-8 text-sm text-muted-foreground">Réponds aux mêmes questions qu&apos;un adversaire, en direct.</p>

        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">⚡ Partie rapide</h2>
        <DuelCreateJoin themes={duelThemes} />

        {history.length > 0 && (
          <div className="mb-8 rounded-lg border border-border p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Historique</h2>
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

        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">🏆 Best of X</h2>
        <DuelMatchCreateJoin themes={duelThemes} />

        {matchHistory.length > 0 && (
          <div className="rounded-lg border border-border p-4">
            <h2 className="mb-3 font-semibold">Historique Best of X</h2>
            <ul className="divide-y divide-border">
              {matchHistory.map((m) => (
                <li key={m.id} className="py-2">
                  <Link href={`/duel/match/${m.id}`} className="flex items-center justify-between text-sm hover:opacity-70">
                    <span>
                      {m.opponent ?? "Adversaire inconnu"}{" "}
                      <span className="text-xs text-muted-foreground">{MATCH_FORMAT_LABEL[m.format]}</span>
                    </span>
                    <span className="text-muted-foreground">
                      {m.myWins}–{m.opponentWins} · {new Date(m.createdAt).toLocaleDateString("fr-FR")}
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
