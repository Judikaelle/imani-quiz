import { ViewTransition } from "react";
import { ListeDuMenu, MODES_DE_JEU } from "@/components/menu/liste-du-menu";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";

/** Le compte s'écrit d'après la liste : « Deux modes » restait affiché au-dessus de trois tuiles. */
const NOMBRE_EN_LETTRES: Record<number, string> = { 2: "Deux", 3: "Trois", 4: "Quatre", 5: "Cinq", 6: "Six" };

/**
 * Le choix du mode de jeu.
 *
 * Les modes vivaient en tête du menu principal, devant les écrans de
 * service — options, statistiques, erreurs, nouveautés. Sept entrées à lire
 * pour en choisir une, alors qu'on arrive presque toujours pour jouer. Les
 * regrouper laisse au menu la question qu'il pose vraiment : jouer, ou autre
 * chose.
 */
export default async function JouerPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-10 py-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col gap-10">
          <div className="ui-arrivee">
            <p className="mb-2 text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">
              À plusieurs, ou seul
            </p>
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              Jouer
            </h1>
          </div>

          <ListeDuMenu entrees={MODES_DE_JEU} etiquette="Modes de jeu" />
        </div>

        {/* Le même paquet de cartes que le menu, incliné dans l'autre sens :
            on est un cran plus loin, pas ailleurs. */}
        <div className="hidden items-center justify-center lg:flex" aria-hidden="true">
          <div className="relative h-[26rem] w-[19rem] -rotate-6">
            <div className="candy-card absolute inset-0 rotate-[9deg]" style={{ background: "color-mix(in srgb, var(--candy-p1) 12%, var(--card))" }} />
            <div className="candy-card absolute inset-0 rotate-[4deg]" style={{ background: "color-mix(in srgb, var(--candy-p1) 20%, var(--card))" }} />
            <div
              className="candy-card absolute inset-0 flex flex-col items-center justify-center gap-5"
              style={{ background: "color-mix(in srgb, var(--candy-p1) 28%, var(--card))" }}
            >
              <span className="candy-joker text-[7rem] leading-none">🎲</span>
              <span className="candy-title text-4xl" style={{ color: "var(--candy-p2)" }}>
                {NOMBRE_EN_LETTRES[MODES_DE_JEU.length] ?? MODES_DE_JEU.length} modes
              </span>
            </div>
          </div>
        </div>
      </div>
    </ViewTransition>
  );
}
