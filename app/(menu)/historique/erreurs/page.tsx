import { ViewTransition } from "react";
import { DuelMistakes } from "@/components/quiz/duel-mistakes";
import { getSessionUsername } from "@/lib/auth/session";
import { listDuelMistakes } from "@/lib/duel/history";
import { navTransition } from "@/lib/nav/transition";

/**
 * Le journal des erreurs, onglet de l'Historique.
 *
 * Séparé des statistiques : celles-ci disent comment on joue, celui-ci sert à
 * apprendre. Ce sont deux gestes différents, et les mélanger enterrerait le
 * second sous des courbes — d'où un onglet à lui, et non une section de plus.
 */
export default async function ErreursPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const mistakes = await listDuelMistakes(username);

  return (
    <ViewTransition {...navTransition}>
      <section aria-labelledby="titre-des-erreurs" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h2 id="titre-des-erreurs" className="sr-only">
            Mes erreurs
          </h2>
          <p className="text-sm text-muted-foreground">Ce qui est tombé à côté, et de quoi ne pas recommencer.</p>
        </div>
        <DuelMistakes mistakes={mistakes} />
      </section>
    </ViewTransition>
  );
}
