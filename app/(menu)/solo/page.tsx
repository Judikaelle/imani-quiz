import { ViewTransition } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { SoloCreatePanel } from "@/components/solo/solo-create";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { listerSeances } from "@/lib/solo/queries";

/**
 * L'écran d'où part une séance d'entraînement.
 *
 * Volontairement plus court que celui du duel : on vient ici pour réviser dix
 * minutes, et trois réglages suffisent — les matières, le nombre de questions,
 * le temps par question.
 */
export default async function SoloConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  // Même règle qu'au duel : un compte de démonstration ne lit jamais le
  // corpus, pas même la liste des matières.
  const isDemo = isDemoUsername(username);
  const [allThemes, seances] = await Promise.all([
    isDemo ? Promise.resolve([]) : listQuizThemes(),
    listerSeances(username),
  ]);
  const themes = allThemes.filter((t) => t.slug.startsWith("cg-"));

  return (
    <ViewTransition {...navTransition}>
      <DuelStage />
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            Entraînement
          </h1>
          <p className="text-sm text-muted-foreground">
            Seul, à ton rythme, avec la correction après chaque question.
          </p>
        </div>

        <SoloCreatePanel themes={themes} />

        {seances.length > 0 && (
          <div className="candy-panel mt-6 p-5">
            <h2 className="mb-3 font-black">Dernières séances</h2>
            <ul className="flex flex-col gap-1 text-sm">
              {seances.map((s) => (
                <li key={s.id} className="flex items-baseline justify-between gap-4">
                  <span>
                    {s.questionIds.length} question{s.questionIds.length > 1 ? "s" : ""}
                    {s.finishedAt ? "" : " — laissée en cours"}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {s.createdAt.toLocaleDateString("fr-FR")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ViewTransition>
  );
}
