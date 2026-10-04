import { DateLocale } from "@/components/ui/date-locale";
import { ViewTransition } from "react";
import Link from "next/link";
import { DuelMatchCreatePanel, DuelMatchJoinPanel } from "@/components/quiz/duel-match-create-join";
import { HistoryTrend } from "@/components/quiz/history-trend";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelMatchHistory } from "@/lib/duel/match";
import { playoffLabel } from "@/lib/duel/match-format";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

/** L'issue d'un match, en une couleur — la même que côté duel. */
const TEINTE_DISSUE = {
  win: "var(--candy-win)",
  loss: "var(--candy-lose)",
  draw: "var(--candy-gold)",
} as const;

export default async function DuelMatchConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  // Même garde que app/(menu)/duel/page.tsx : un compte de démo ne touche
  // jamais quiz_question, donc pas de liste de thèmes à aller chercher.
  const [matchHistory, themes] = await Promise.all([
    listDuelMatchHistory(username),
    isDemoUsername(username) ? Promise.resolve([]) : listQuizThemes(),
  ]);
  const results: ("win" | "loss" | "draw")[] = matchHistory.map((m) =>
    m.myWins > m.opponentWins ? "win" : m.myWins < m.opponentWins ? "loss" : "draw",
  );

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
            Playoffs
          </h1>
          <p className="text-sm text-muted-foreground">
            Plusieurs manches, un thème par manche — tiré au sort ou choisi par tes soins.
          </p>
        </div>

        {/* Même gabarit que Duel et Entraînement : ce qu'on vient faire à
            gauche, ce qu'on a déjà fait à droite. « Rejoindre » descend sous
            les portes — on ne rejoint que si quelqu'un vient d'envoyer un
            code, ce qui n'a pas le poids d'un panneau en tête de colonne. */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="flex flex-col gap-4">
            <DuelMatchCreatePanel themes={themes} />
            <DuelMatchJoinPanel />
          </div>

          <div className="candy-card p-5">
            <h2 className="mb-3 font-black">Tes derniers Playoffs</h2>
            {matchHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground">Pas encore de Playoffs terminés.</p>
            ) : (
              <>
                <HistoryTrend results={[...results].reverse()} className="mb-4" />
                <ul className="flex flex-col">
                  {matchHistory.slice(0, 6).map((m) => {
                    const issue = m.myWins > m.opponentWins ? "win" : m.myWins < m.opponentWins ? "loss" : "draw";
                    return (
                      <li key={m.id} className="border-b-2 border-accent last:border-b-0">
                        <Link
                          href={`/duel/match/${m.id}`}
                          transitionTypes={[NAV_FORWARD]}
                          className="flex items-center gap-3 py-2.5 transition hover:opacity-80"
                        >
                          <span aria-hidden="true" className="h-7 w-2 shrink-0 rounded" style={{ background: TEINTE_DISSUE[issue] }} />
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-sm font-bold">{m.opponent ?? "Adversaire inconnu"}</span>
                            <span className="text-xs text-muted-foreground">{playoffLabel(m.maxRounds)}</span>
                          </span>
                          <span className="shrink-0 font-mono text-sm font-black">
                            {m.myWins}–{m.opponentWins}
                          </span>
                          <span className="shrink-0 font-mono text-xs text-muted-foreground">
                            <DateLocale ms={new Date(m.createdAt).getTime()} options={{ day: "2-digit", month: "2-digit" }} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
