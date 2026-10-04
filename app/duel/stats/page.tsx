import { DateLocale } from "@/components/ui/date-locale";
import { ViewTransition } from "react";
import Link from "next/link";
import {
  CalibrationParMatiere,
  ParMatiere,
  Rendement,
  Ventilation,
} from "@/components/quiz/bilan-panels";
import { CalibrationPanel } from "@/components/quiz/calibration-panel";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelCalibration, getDuelStats, listDuelHistory } from "@/lib/duel/history";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { getDuelBilan } from "@/lib/duel/bilan";
import { themeIcon } from "@/lib/quiz/theme-icons";

/** Les trois issues, dans la couleur qu'elles ont partout ailleurs dans le jeu. */
const OUTCOMES = [
  { key: "wins", label: "Victoires", tone: "var(--candy-win)" },
  { key: "losses", label: "Défaites", tone: "var(--candy-lose)" },
  { key: "draws", label: "Nuls", tone: "var(--candy-gold)" },
] as const;

export default async function DuelStatsPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const [stats, themes, calibration, history, bilan] = await Promise.all([
    getDuelStats(username),
    listQuizThemes(),
    getDuelCalibration(username),
    listDuelHistory(username),
    getDuelBilan(username),
  ]);
  const themeNames = new Map(themes.map((t) => [t.slug, t.name]));
  const total = stats.wins + stats.losses + stats.draws;

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
          <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
              Stats de duel
            </h1>
            <p className="text-sm text-muted-foreground">Tous duels terminés confondus.</p>
          </div>

          {total === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun duel terminé pour l&apos;instant.</p>
          ) : (
            <>
              {/* Le rendement d'abord : « combien me rapporte une question »
                  est la question qu'on se pose en ouvrant cet écran, et trois
                  compteurs de parties n'y répondent pas. */}
              <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
                <Rendement bilan={bilan} />
                <div className="grid gap-6 sm:grid-cols-3">
                  {OUTCOMES.map((outcome) => (
                  <div key={outcome.key} className="candy-card p-7 text-center" style={{ borderColor: outcome.tone }}>
                    <p className="mb-2 text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">
                      {outcome.label}
                    </p>
                    <p className="text-6xl font-black tabular-nums" style={{ color: outcome.tone }}>
                      {stats[outcome.key]}
                    </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mb-6 flex flex-wrap gap-3 text-xs font-bold">
                {stats.currentStreak && (
                  <span className="candy-panel px-4 py-2">
                    🔥 Série en cours : {stats.currentStreak.length}{" "}
                    {stats.currentStreak.result === "wins" ? "victoire" : "défaite"}
                    {stats.currentStreak.length > 1 ? "s" : ""} d&apos;affilée
                  </span>
                )}
                <span className="candy-panel px-4 py-2 text-muted-foreground">
                  Meilleure série de victoires : {stats.longestWinStreak}
                </span>
              </div>

              <div className="grid items-start gap-6 lg:grid-cols-2">
                <div className="candy-card p-7">
                  <h2 className="mb-5 text-lg font-black">Par thème</h2>
                  <ul className="flex flex-col gap-4">
                    {stats.byTheme.map((t) => {
                      const played = t.wins + t.losses + t.draws;
                      // Part de victoires sur ce thème : la barre dit d'un coup
                      // d'œil ce que la ligne de chiffres demandait de calculer.
                      const share = played > 0 ? Math.round((t.wins / played) * 100) : 0;
                      return (
                        <li key={t.theme}>
                          <div className="mb-1.5 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-2 font-bold">
                              <span aria-hidden="true">{t.theme === "culture-generale" ? "🎲" : themeIcon(t.theme)}</span>
                              {t.theme === "culture-generale" ? "Toutes matières" : (themeNames.get(t.theme) ?? t.theme)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {t.wins}V · {t.losses}D{t.draws > 0 ? ` · ${t.draws}N` : ""}
                            </span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-accent">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${share}%`,
                                background: share >= 60 ? "var(--candy-win)" : share >= 40 ? "var(--candy-gold)" : "var(--candy-lose)",
                              }}
                            />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <CalibrationPanel buckets={calibration} />

                <Ventilation bilan={bilan} />

                <ParMatiere bilan={bilan} noms={themeNames} />
              </div>

              <div className="mt-6">
                <CalibrationParMatiere bilan={bilan} noms={themeNames} />
              </div>

              {/* La liste complète vit ici, et pas sur l'écran de
                  configuration, où elle repoussait le formulaire hors de vue
                  à mesure que les parties s'accumulaient. */}
              <div className="candy-card mt-6 p-7">
                <h2 className="mb-5 text-lg font-black">Tous les duels</h2>
                <ul className="divide-y divide-border">
                  {history.map((h) => {
                    const issue =
                      h.myScore > h.opponentScore ? "win" : h.myScore < h.opponentScore ? "loss" : "draw";
                    return (
                      <li key={h.id}>
                        <Link
                          href={`/duel/${h.id}`}
                          transitionTypes={[NAV_FORWARD]}
                          className="flex items-center justify-between gap-4 py-2.5 text-sm hover:opacity-70"
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{
                                background:
                                  issue === "win"
                                    ? "var(--candy-win)"
                                    : issue === "loss"
                                      ? "var(--candy-lose)"
                                      : "var(--candy-gold)",
                              }}
                            />
                            {h.opponent ?? "Adversaire inconnu"}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {h.myScore}–{h.opponentScore} · <DateLocale ms={new Date(h.createdAt).getTime()} options={{ day: "2-digit", month: "2-digit", year: "numeric" }} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </div>
      </ViewTransition>
    </>
  );
}
