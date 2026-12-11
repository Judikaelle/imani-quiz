import type { Metadata } from "next";
import { ViewTransition } from "react";
import { JournalFiltrable } from "@/components/menu/journal-filtrable";
import { VERSION } from "@/lib/changelog";
import { JOURNAL_PAR_LANGUE } from "@/lib/changelog-filtre";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { alternatesDe } from "@/lib/seo/public";
import { navTransition } from "@/lib/nav/transition";

/** Une page publique : son titre, sa description et ses deux versions (lib/seo/public.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.nav.titres.nouveautes, description: t.meta.pages.nouveautes, alternates: alternatesDe("/nouveautes", langue) };
}

/**
 * Ce qui a changé dans le jeu, lisible depuis le menu.
 *
 * Le journal vient du code (lib/changelog.ts) et part donc avec le
 * déploiement : ce qu'on lit ici correspond toujours à ce qu'on a sous les
 * doigts, ce qu'un journal en base ne garantirait pas.
 *
 * Le tri vit dans un composant de navigateur (JournalFiltrable), pas ici : la
 * page reste rendue sur le serveur, et seules les pastilles ont besoin d'un
 * état.
 */
export default async function NouveautesPage() {
  const [dico, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const t = dico.pages.nouveautes;
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            {t.titre}
          </h1>
          {/* La v1 est le repère : elle sera atteinte quand tous les modes de
              jeu prévus seront jouables. Le dire évite de lire « v0.30 » comme
              un jeu inachevé plutôt que comme un jeu en route. */}
          <p className="text-sm text-muted-foreground">
            {t.version(VERSION)}
          </p>
        </div>

        <JournalFiltrable journal={JOURNAL_PAR_LANGUE[langue]} />
      </div>
    </ViewTransition>
  );
}
