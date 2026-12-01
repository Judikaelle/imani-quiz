import { ViewTransition } from "react";
import { OptionsPanel } from "@/components/quiz/options/panneau";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { playerName } from "@/lib/duel/display";
import { traductions } from "@/lib/i18n/serveur";
import { navTransition } from "@/lib/nav/transition";

export default async function OptionsPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route
  const t = (await traductions()).options;

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-5xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-6">
          <h1 className="candy-title text-5xl sm:text-6xl">{t.titre}</h1>
          <p className="text-sm text-muted-foreground">{t.aide}</p>
        </div>

        <OptionsPanel profil={{ playerName: playerName(username), isDemo: isDemoUsername(username) }} />
      </div>
    </ViewTransition>
  );
}
