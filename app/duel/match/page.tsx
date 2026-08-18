import Link from "next/link";
import { DuelMatchCreateJoin } from "@/components/quiz/duel-match-create-join";
import { DuelStage } from "@/components/quiz/duel-stage";
import { MenuMusic } from "@/components/quiz/menu-music";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelMatchHistory } from "@/lib/duel/match";
import { MATCH_FORMAT_LABEL } from "@/lib/duel/match-format";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function DuelMatchConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const isDemo = isDemoUsername(username);
  const [allThemes, matchHistory] = await Promise.all([
    isDemo ? Promise.resolve([]) : listQuizThemes(),
    listDuelMatchHistory(username),
  ]);
  const duelThemes = allThemes.filter((t) => t.slug.startsWith("cg-"));

  return (
    <>
      <DuelStage />
      <MenuMusic />
      <div className="relative z-10 mx-auto max-w-md px-6 py-10">
        <Link href="/" className="mb-4 inline-block text-xs text-muted-foreground hover:text-foreground">
          ← Menu
        </Link>
        <h1 className="candy-title mb-2 text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
          Best of X
        </h1>
        <p className="mb-8 text-sm text-muted-foreground">Plusieurs manches, un thème différent à chaque fois.</p>

        <DuelMatchCreateJoin themes={duelThemes} />

        {matchHistory.length > 0 && (
          <div className="candy-panel p-5">
            <h2 className="mb-3 font-black">Historique</h2>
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
