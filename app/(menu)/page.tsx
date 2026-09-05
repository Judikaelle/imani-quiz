import { ViewTransition } from "react";
import Link from "next/link";
import { getSessionUsername } from "@/lib/auth/session";
import { playerName } from "@/lib/duel/display";
import { VERSION } from "@/lib/changelog";
import { peutDebugger } from "@/lib/debug/acces";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";

/**
 * Le menu principal, en grammaire de jeu PC : une liste verticale à gauche,
 * une illustration à droite.
 *
 * La version précédente était une colonne centrée en max-w-md — correcte sur
 * téléphone, mais sur un écran large elle laissait deux tiers de vide de part
 * et d'autre de deux tuiles. Le 16:9 sert ici à ce qu'il sert dans un menu de
 * jeu : donner du poids au titre et rendre les entrées lisibles d'un coup
 * d'œil, sans rien mettre sous la ligne de flottaison.
 */

const ENTRIES = [
  { href: "/duel", icon: "⚔️", label: "Duel", aside: "une manche", background: "var(--candy-p1)", border: "var(--candy-p1-deep)" },
  { href: "/duel/match", icon: "🏆", label: "Playoffs", aside: "BO3 · BO5 · BO7", background: "var(--candy-magic)", border: "var(--candy-p1-deep)" },
  { href: "/solo", icon: "🎯", label: "Entraînement", aside: "seul, à ton rythme", background: "var(--candy-win)", border: "var(--candy-win-deep)" },
  { href: "/options", icon: "⚙️", label: "Options", aside: "plein écran · son · manette", background: "var(--card)", border: "var(--border)" },
  { href: "/duel/stats", icon: "📊", label: "Statistiques", aside: "duels joués", background: "var(--card)", border: "var(--border)" },
  { href: "/duel/erreurs", icon: "💡", label: "Mes erreurs", aside: "revoir et retenir", background: "var(--card)", border: "var(--border)" },
  { href: "/nouveautes", icon: "✨", label: "Nouveautés", aside: `v${VERSION}`, background: "var(--card)", border: "var(--border)" },
];

/** Réservée aux comptes nommés — voir lib/debug/acces.ts, qui porte la garde. */
const DEBUG = {
  href: "/debug",
  icon: "🔧",
  label: "Debug",
  aside: "corpus · projecteur · animations",
  background: "var(--card)",
  border: "var(--border)",
};

export default async function MainMenuPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts already guarantees a session for every route

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-10 py-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col gap-10">
          <div className="duel-drop">
            <p className="mb-2 text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">
              Bienvenue, {playerName(username)}
            </p>
            <h1 className="candy-title duel-boing text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              Tricky Quiz
            </h1>
          </div>

          <nav aria-label="Menu principal" className="flex flex-col gap-3.5">
            {[...ENTRIES, ...(peutDebugger(username) ? [DEBUG] : [])].map((entry, i) => (
              <Link
                key={entry.href}
                href={entry.href}
                // La manette se pose sur Duel en arrivant, pas sur le premier
                // bouton du document — qui est celui du volume.
                data-gamepad-default={i === 0 ? "" : undefined}
                transitionTypes={[NAV_FORWARD]}
                className="duel-boing candy-btn flex items-center gap-4 px-7 py-5 text-xl"
                style={{
                  background: entry.background,
                  borderColor: entry.border,
                  color: i < 3 ? "#fff" : "var(--foreground)",
                  animationDelay: `${120 + i * 90}ms`,
                }}
              >
                <span className="text-2xl leading-none">{entry.icon}</span>
                <span className="font-black">{entry.label}</span>
                <span className="ml-auto text-[0.7rem] font-bold opacity-70">{entry.aside}</span>
              </Link>
            ))}
          </nav>
        </div>

        {/* Un paquet de cartes plutôt qu'une illustration : le jeu n'en a pas,
            et trois rectangles décalés dans la palette existante tiennent la
            moitié droite sans rien inventer de neuf. */}
        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <div className="relative h-[26rem] w-[19rem] rotate-6">
            <div className="candy-card absolute inset-0 -rotate-[9deg]" style={{ background: "color-mix(in srgb, var(--candy-magic) 12%, var(--card))" }} />
            <div className="candy-card absolute inset-0 -rotate-[4deg]" style={{ background: "color-mix(in srgb, var(--candy-magic) 20%, var(--card))" }} />
            <div
              className="candy-card absolute inset-0 flex flex-col items-center justify-center gap-5"
              style={{ background: "color-mix(in srgb, var(--candy-magic) 28%, var(--card))" }}
            >
              <span className="candy-joker text-[7rem] leading-none">🃏</span>
              <span className="candy-title text-4xl" style={{ color: "var(--candy-p2)" }}>
                Duel
              </span>
            </div>
          </div>
        </div>

        <p className="col-span-full flex flex-wrap justify-center gap-x-6 gap-y-2 text-[0.7rem] font-bold text-muted-foreground lg:justify-start">
          <span>🎮 Manette prise en charge</span>
          <span>Entrée — valider</span>
          <span>Échap — pause</span>
        </p>
      </div>
    </ViewTransition>
  );
}
