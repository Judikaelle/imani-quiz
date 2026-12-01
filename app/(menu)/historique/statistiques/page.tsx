import { nomDeMatiere as nomTraduit } from "@/lib/i18n/matieres";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { enTexte } from "@/lib/apparence";
import { ViewTransition } from "react";
import {
  CalibrationParMatiere,
  nomDeMatiere,
  ParMatiere,
  Rendement,
  Ventilation,
} from "@/components/quiz/bilan-panels";
import { CalibrationPanel } from "@/components/quiz/calibration-panel";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelCalibration } from "@/lib/duel/history";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { getDuelBilan } from "@/lib/duel/bilan";
import { themeIcon } from "@/lib/quiz/theme-icons";
import { listerLePalmares, palmaresDe } from "@/lib/stats/resultats";

/** Les trois issues, dans la couleur qu'elles ont partout ailleurs dans le jeu. */
const OUTCOMES = [
  { key: "victoires", tone: "var(--candy-win)" },
  { key: "defaites", tone: "var(--candy-lose)" },
  { key: "nuls", tone: "var(--candy-gold)" },
] as const;

/**
 * L'onglet Statistiques de l'Historique : comment on joue. La liste des
 * parties, qui vivait à son pied, est devenue l'onglet Parties.
 */
export default async function StatistiquesPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  // Tous les modes : le duel est sorti du menu, et la page ne comptait que
  // lui — dix parties de Multijoueur y donnaient « Aucun duel terminé ».
  // Les Playoffs aussi, depuis le 30 octobre 2026 : un match, une issue.
  const [langue, t] = await Promise.all([langueDeLaRequete(), traductions()]);
  const s = t.collection.statistiques;
  const [resultats, themes, calibration, bilan] = await Promise.all([
    listerLePalmares(username),
    listQuizThemes(),
    getDuelCalibration(username),
    getDuelBilan(username),
  ]);
  const themeNames = new Map(themes.map((t) => [t.slug, nomTraduit(t.slug, t.name, langue)]));
  const stats = palmaresDe(resultats);
  const total = resultats.length;

  return (
    <ViewTransition {...navTransition}>
      <section aria-labelledby="titre-des-statistiques">
        <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h2 id="titre-des-statistiques" className="sr-only">
            {s.titre}
          </h2>
          <p className="text-sm text-muted-foreground">{s.intro}</p>
        </div>

        {total === 0 ? (
          <p className="text-sm text-muted-foreground">{s.vide}</p>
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
                  <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
                    {s[outcome.key]}
                  </p>
                  <p className="text-6xl font-black tabular-nums" style={{ color: enTexte(outcome.tone) }}>
                    {stats[outcome.key]}
                  </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-3 text-xs font-bold">
              {stats.serieEnCours && (
                <span className="candy-panel px-4 py-2">
                  {s.serieEnCours(stats.serieEnCours.issue, stats.serieEnCours.longueur)}
                </span>
              )}
              <span className="candy-panel px-4 py-2 text-muted-foreground">
                {s.meilleureSerie(stats.meilleureSerie)}
              </span>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-2">
              <div className="candy-card p-7">
                <h2 className="mb-5 text-lg font-black">{s.parTheme}</h2>
                <ul className="flex flex-col gap-4">
                  {stats.parTheme.map((r) => {
                    const played = r.victoires + r.defaites + r.nuls;
                    // Part de victoires sur ce thème : la barre dit d'un coup
                    // d'œil ce que la ligne de chiffres demandait de calculer.
                    const share = played > 0 ? Math.round((r.victoires / played) * 100) : 0;
                    return (
                      <li key={r.theme}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 font-bold">
                            <span aria-hidden="true">
                              {r.theme === "culture-generale" || r.theme === "plusieurs" ? "🎲" : themeIcon(r.theme)}
                            </span>
                            {nomDeMatiere(r.theme, themeNames, t)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {s.bilanParTheme(r.victoires, r.defaites, r.nuls)}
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
          </>
        )}
      </section>
    </ViewTransition>
  );
}
