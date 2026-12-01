import { ViewTransition } from "react";
import { QuestionsRencontrees } from "@/components/historique/questions-rencontrees";
import { filtreDe } from "@/lib/duel/filtres-des-questions";
import { getSessionUsername } from "@/lib/auth/session";
import { traductions } from "@/lib/i18n/serveur";
import { listQuestionsRencontrees } from "@/lib/duel/history";
import { navTransition } from "@/lib/nav/transition";

/**
 * Les questions rencontrées, onglet de l'Historique — et Mes erreurs, qui en
 * est devenu un filtre (Pierre, le 1er novembre 2026).
 *
 * Séparé des statistiques : celles-ci disent comment on joue, celui-ci sert à
 * apprendre. `?filtre=` ouvre un filtre précis : les anciennes adresses de
 * Mes erreurs mènent à « Mes erreurs » (next.config.ts).
 */
export default async function QuestionsPage({ searchParams }: { searchParams: Promise<{ filtre?: string }> }) {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  const [questions, { filtre }, t] = await Promise.all([listQuestionsRencontrees(username), searchParams, traductions()]);
  const c = t.collection.questions;

  return (
    <ViewTransition {...navTransition}>
      <section aria-labelledby="titre-des-questions" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h2 id="titre-des-questions" className="sr-only">
            {c.titre}
          </h2>
          <p className="text-sm text-muted-foreground">{c.intro}</p>
        </div>
        <QuestionsRencontrees questions={questions} filtreInitial={filtreDe(filtre)} />
      </section>
    </ViewTransition>
  );
}
