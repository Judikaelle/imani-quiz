import { ViewTransition } from "react";
import { ListeDuMenu, modesDeJeu } from "@/components/menu/liste-du-menu";
import { RejoindreUneTable } from "@/components/menu/rejoindre-une-table";
import { getSessionUsername } from "@/lib/auth/session";
import { traductions } from "@/lib/i18n/serveur";
import { navTransition } from "@/lib/nav/transition";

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
  const t = await traductions();
  if (!username) return null; // proxy.ts garantit déjà une session

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-10 py-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col gap-10">
          <div className="ui-arrivee">
            <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
              {t.menu.jouer.surtitre}
            </p>
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              {t.menu.jouer.titre}
            </h1>
          </div>

          <ListeDuMenu entrees={modesDeJeu(t)} etiquette={t.menu.jouer.etiquette} />
        </div>

        {/* Rejoindre, là où vivait le paquet de cartes : le code se tape avant
            de choisir un mode — on ne sait pas toujours à quoi l'on est
            invité. Il était sur chaque écran de configuration, fondus dans le
            salon le 30 octobre 2026. */}
        <div className="flex items-center justify-center">
          <RejoindreUneTable />
        </div>
      </div>
    </ViewTransition>
  );
}
