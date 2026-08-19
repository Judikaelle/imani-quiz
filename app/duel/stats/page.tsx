import { ViewTransition } from "react";
import Link from "next/link";
import { CalibrationPanel } from "@/components/quiz/calibration-panel";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelCalibration, getDuelStats } from "@/lib/duel/queries";
import { NAV_BACK, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { themeIcon } from "@/lib/quiz/theme-icons";

export default async function DuelStatsPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const [stats, themes, calibration] = await Promise.all([
    getDuelStats(username),
    listQuizThemes(),
    getDuelCalibration(username),
  ]);
  const themeNames = new Map(themes.map((t) => [t.slug, t.name]));
  const total = stats.wins + stats.losses + stats.draws;

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="mx-auto max-w-md px-6 py-10">
          <Link href="/duel" transitionTypes={[NAV_BACK]} className="mb-4 inline-block text-xs text-muted-foreground hover:text-foreground">
            ← Duel
          </Link>
          <h1 className="mb-2 text-2xl font-semibold tracking-tight">Stats de duel</h1>
          <p className="mb-6 text-sm text-muted-foreground">Ton bilan face à ton adversaire, tous duels terminés confondus.</p>

          {total === 0 ? (
            <p className="text-sm text-muted-foreground">Aucun duel terminé pour l&apos;instant.</p>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg border border-border p-3">
                  <div className="text-2xl font-bold">{stats.wins}</div>
                  <div className="text-xs text-muted-foreground">Victoires</div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-2xl font-bold">{stats.losses}</div>
                  <div className="text-xs text-muted-foreground">Défaites</div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <div className="text-2xl font-bold">{stats.draws}</div>
                  <div className="text-xs text-muted-foreground">Nuls</div>
                </div>
              </div>

              <div className="mb-8 space-y-1 text-sm">
                {stats.currentStreak && (
                  <p>
                    Série en cours :{" "}
                    <span className="font-semibold">
                      {stats.currentStreak.length} {stats.currentStreak.result === "wins" ? "victoire" : "défaite"}
                      {stats.currentStreak.length > 1 ? "s" : ""} d&apos;affilée
                    </span>
                  </p>
                )}
                <p className="text-muted-foreground">Meilleure série de victoires : {stats.longestWinStreak}</p>
              </div>

              <CalibrationPanel buckets={calibration} />

              <h2 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">Par thème</h2>
              <ul className="divide-y divide-border">
                {stats.byTheme.map((t) => (
                  <li key={t.theme} className="flex items-center justify-between py-2 text-sm">
                    <span className="flex items-center gap-1.5">
                      <span aria-hidden="true">{t.theme === "culture-generale" ? "🎲" : themeIcon(t.theme)}</span>
                      {t.theme === "culture-generale" ? "Toutes matières" : (themeNames.get(t.theme) ?? t.theme)}
                    </span>
                    <span className="text-muted-foreground">
                      {t.wins}V · {t.losses}D{t.draws > 0 ? ` · ${t.draws}N` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </ViewTransition>
    </>
  );
}
