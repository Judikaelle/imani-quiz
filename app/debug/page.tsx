import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { DebugPanel } from "@/components/debug/debug-panel";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { getCorpusStats, getJeuStats } from "@/lib/debug/stats";
import { playerName } from "@/lib/duel/display";
import { listDuelHistory } from "@/lib/duel/history";
import { navTransition } from "@/lib/nav/transition";

/**
 * Le mode debug, réservé aux comptes nommés.
 *
 * `notFound()` plutôt qu'une redirection ou un message : un compte de
 * démonstration n'a pas à apprendre que cet écran existe. La garde est ici,
 * côté serveur, et non seulement sur le lien du menu — masquer une entrée ne
 * ferme pas une adresse.
 */
export default async function DebugPage() {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) notFound();

  const [corpus, jeu, historique] = await Promise.all([getCorpusStats(), getJeuStats(), listDuelHistory(username!)]);

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
          <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
              Debug
            </h1>
            <p className="text-sm text-muted-foreground">
              Les vrais composants du jeu, montés à la demande. Rien n&apos;est simulé : ce qui s&apos;affiche ici
              s&apos;affiche en partie.
            </p>
          </div>

          <DebugPanel
            username={playerName(username!)}
            corpus={corpus}
            jeu={jeu}
            duels={historique.slice(0, 8).map((d) => ({ id: d.id, opponent: d.opponent, createdAt: d.createdAt }))}
          />
        </div>
      </ViewTransition>
    </>
  );
}
