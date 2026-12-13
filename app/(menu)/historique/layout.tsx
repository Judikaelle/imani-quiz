import { redirect } from "next/navigation";
import { type ReactNode, Suspense, ViewTransition } from "react";
import { aUnHistorique } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { OngletsDeLHistorique } from "@/components/historique/onglets";
import { PastilleARevoir } from "@/components/historique/pastille-a-revoir";
import { traductions } from "@/lib/i18n/serveur";
import { navTransition } from "@/lib/nav/transition";

/**
 * L'Historique : les Parties, les Statistiques et Mes erreurs sous un même
 * titre, à onglets — Pierre, le 30 octobre 2026. Trois entrées de menu pour
 * une seule question, « qu'est-ce que j'ai fait, et qu'en tirer ».
 *
 * Le titre et les onglets vivent ici, dans la mise en page : ils restent en
 * place d'un onglet à l'autre, et seul le contenu se fond dans le suivant.
 * Dans le groupe du menu, la musique du menu continue d'y jouer.
 */
export default async function HistoriqueLayout({ children }: { children: ReactNode }) {
  // Masqué aux invités, onglets compris : voir aUnHistorique.
  if (!aUnHistorique(await getSessionUsername())) redirect("/");
  const t = (await traductions()).collection.historique;
  return (
    <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-10 pt-20 sm:px-10">
      <ViewTransition {...navTransition}>
        <div className="mb-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <h1 className="candy-title text-6xl leading-[0.85] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              {t.titre}
            </h1>
            <p className="text-sm text-muted-foreground">{t.sousTitre}</p>
          </div>
          <OngletsDeLHistorique
            aRevoir={
              <Suspense fallback={null}>
                <PastilleARevoir />
              </Suspense>
            }
          />
        </div>
      </ViewTransition>
      {children}
    </div>
  );
}
