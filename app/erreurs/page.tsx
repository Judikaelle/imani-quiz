import { ViewTransition } from "react";
import { DuelMistakes } from "@/components/quiz/duel-mistakes";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelMistakes } from "@/lib/duel/history";
import { navTransition } from "@/lib/nav/transition";

/**
 * Le journal des erreurs.
 *
 * Séparé des statistiques : celles-ci disent comment on joue, celui-ci sert à
 * apprendre. Ce sont deux gestes différents, et les mélanger enterrerait le
 * second sous des courbes.
 */
export default async function ErreursPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const mistakes = await listDuelMistakes(username);

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
          <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-lose)" }}>
              Mes erreurs
            </h1>
            <p className="text-sm text-muted-foreground">
              Ce qui est tombé à côté, et de quoi ne pas recommencer.
            </p>
          </div>

          <DuelMistakes mistakes={mistakes} />
        </div>
      </ViewTransition>
    </>
  );
}
