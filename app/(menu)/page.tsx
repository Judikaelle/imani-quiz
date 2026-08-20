import { ViewTransition } from "react";
import Link from "next/link";
import { getSessionUsername } from "@/lib/auth/session";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

export default async function MainMenuPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5rem)] max-w-md flex-col items-center justify-center gap-10 px-6 py-10 text-center">
        <div className="duel-drop">
          <p className="mb-2 text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">
            Bienvenue
          </p>
          <h1 className="candy-title duel-boing text-6xl sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
            Tricky Quiz
          </h1>
        </div>

        <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
          <Link
            href="/duel"
            transitionTypes={[NAV_FORWARD]}
            className="duel-boing candy-btn flex flex-col items-center gap-2 px-6 py-10 text-white"
            style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", animationDelay: "120ms" }}
          >
            <span className="text-5xl">⚔️</span>
            <span className="text-2xl font-black">Duel</span>
          </Link>
          <Link
            href="/duel/match"
            transitionTypes={[NAV_FORWARD]}
            className="duel-boing candy-btn flex flex-col items-center gap-2 px-6 py-10 text-white"
            style={{ background: "var(--candy-magic)", borderColor: "var(--candy-p1-deep)", animationDelay: "220ms" }}
          >
            <span className="text-5xl">🏆</span>
            <span className="text-2xl font-black">Playoffs</span>
          </Link>
        </div>

        <Link
          href="/duel/stats"
          transitionTypes={[NAV_FORWARD]}
          className="text-xs text-muted-foreground underline hover:text-foreground"
        >
          📊 Statistiques
        </Link>
      </div>
    </ViewTransition>
  );
}
