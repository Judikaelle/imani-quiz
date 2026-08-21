import { ViewTransition } from "react";
import Link from "next/link";
import { OptionsPanel } from "@/components/quiz/options-panel";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { playerName } from "@/lib/duel/display";
import { NAV_BACK, navTransition } from "@/lib/nav/transition";

export default async function OptionsPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-5xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-6">
          <Link href="/" transitionTypes={[NAV_BACK]} className="text-xs text-muted-foreground hover:text-foreground">
            ← Menu
          </Link>
          <h1 className="candy-title text-5xl sm:text-6xl">Options</h1>
          <p className="text-sm text-muted-foreground">Réglages gardés sur cet appareil.</p>
        </div>

        <OptionsPanel playerName={playerName(username)} isDemo={isDemoUsername(username)} />
      </div>
    </ViewTransition>
  );
}
