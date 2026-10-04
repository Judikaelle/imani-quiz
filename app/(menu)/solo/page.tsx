import { DateLocale } from "@/components/ui/date-locale";
import Link from "next/link";
import { ViewTransition } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { CeQueTuRetiens } from "@/components/solo/ce-que-tu-retiens";
import { SoloCreatePanel } from "@/components/solo/solo-create";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { listerSeances } from "@/lib/solo/queries";
import { lireRetenues } from "@/lib/solo/retenues";

/**
 * L'écran d'où part une séance d'entraînement.
 *
 * Volontairement plus court que celui du duel : on vient ici pour réviser dix
 * minutes, et trois réglages suffisent — les matières, le nombre de questions,
 * le temps par question.
 */
/**
 * La couleur d'une séance : ce qu'elle a donné, avant même de la lire.
 *
 * Une séance laissée en cours n'a pas de note — elle est en attente, pas
 * ratée, et la peindre en rouge serait un reproche pour un abandon qui n'en
 * est pas un.
 */
function teinteDeSeance(s: { finishedAt: Date | null; justes: number; repondues: number }): string {
  if (!s.finishedAt) return "var(--candy-gold)";
  if (s.repondues === 0) return "var(--border)";
  const part = s.justes / s.repondues;
  return part >= 0.7 ? "var(--candy-win)" : part >= 0.4 ? "var(--candy-gold)" : "var(--candy-lose)";
}

export default async function SoloConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  // Même règle qu'au duel : un compte de démonstration ne lit jamais le
  // corpus, pas même la liste des matières.
  const isDemo = isDemoUsername(username);
  const [allThemes, seances, retenues] = await Promise.all([
    isDemo ? Promise.resolve([]) : listQuizThemes(),
    listerSeances(username),
    // Les retenues ne lisent que la base de jeu : un compte de démonstration a
    // les siennes, sur les questions de démonstration.
    lireRetenues(username),
  ]);
  const themes = allThemes.filter((t) => t.slug.startsWith("cg-"));

  return (
    <ViewTransition {...navTransition}>
      <DuelStage />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            Entraînement
          </h1>
          <p className="text-sm text-muted-foreground">
            Seul, à ton rythme, avec la correction après chaque question.
          </p>
        </div>

        {/* Deux colonnes : ce qu'on vient faire à gauche, ce qu'on a déjà
            fait à droite. L'écran tenait dans une colonne étroite et laissait
            la moitié basse vide — or c'est justement l'écart d'une séance à
            l'autre qui donne envie d'en relancer une. */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <SoloCreatePanel themes={themes} />

          {/* Ce qu'on retient d'abord, les séances ensuite : la première
              répond à « où j'en suis », la seconde à « qu'est-ce que j'ai
              fait ». On vient ici pour la première. */}
          <div className="flex flex-col gap-6">
            <CeQueTuRetiens retenues={retenues} />

            <div className="candy-card p-5">
              <h2 className="mb-3 font-black">Tes dernières séances</h2>
              {seances.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Rien encore. La première séance ouvre cette liste.
                </p>
              ) : (
                <ul className="flex flex-col">
                  {seances.map((s) => (
                    <li key={s.id} className="border-b-2 border-accent last:border-b-0">
                      {/* La ligne mène là où elle parle : une séance finie ouvre
                          son récapitulatif, une séance en cours la reprend. Elle
                          se lisait sans mener nulle part, alors que les deux
                          écrans existaient déjà. */}
                      <Link
                        href={s.finishedAt ? `/solo/${s.id}/recap` : `/solo/${s.id}`}
                        transitionTypes={[NAV_FORWARD]}
                        className="flex items-center gap-3 py-2.5 transition hover:opacity-80"
                      >
                        <span
                          aria-hidden="true"
                          className="h-7 w-2 shrink-0 rounded"
                          style={{ background: teinteDeSeance(s) }}
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-sm font-bold">
                            {s.total} question{s.total > 1 ? "s" : ""}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {s.finishedAt ? `${s.justes} sur ${s.repondues}` : "à reprendre"}
                          </span>
                        </span>
                        <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                          <DateLocale ms={s.createdAt.getTime()} options={{ day: "2-digit", month: "2-digit" }} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
