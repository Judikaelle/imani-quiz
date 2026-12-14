import type { Metadata } from "next";
import { ViewTransition } from "react";
import { NouveautesDesJoueurs } from "@/components/menu/nouveautes-des-joueurs";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { alternatesDe } from "@/lib/seo/public";
import { navTransition } from "@/lib/nav/transition";

/** Une page publique : son titre, sa description et ses deux versions (lib/seo/public.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.nav.titres.nouveautes, description: t.meta.pages.nouveautes, alternates: alternatesDe("/nouveautes", langue) };
}

/**
 * Ce qui a changé dans le jeu, pour qui joue : par jour, sans version
 * (lib/nouveautes.ts). Le journal complet se lit dans l'onglet Journal du
 * mode debug.
 */
export default async function NouveautesPage() {
  const t = (await traductions()).pages.nouveautes;
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10" data-clavier-lecture="">
        <h1 className="candy-title mb-6 text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
          {t.titre}
        </h1>

        <NouveautesDesJoueurs />
      </div>
    </ViewTransition>
  );
}
