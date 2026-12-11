import { ViewTransition } from "react";
import { EntreeSansCompte } from "@/components/auth/entree-sans-compte";
import { LoginForm } from "@/components/auth/login-form";
import { DuelStage } from "@/components/quiz/duel-stage";
import { headers } from "next/headers";
import { traductions } from "@/lib/i18n/serveur";
import { estHoteDAdministration } from "@/lib/seo/public";
import { navTransition } from "@/lib/nav/transition";

/**
 * L'écran de connexion, en deux colonnes.
 *
 * Le titre et ce que le jeu promet à gauche, le formulaire à droite : une
 * façade de lanceur plutôt qu'un champ de saisie flottant au milieu du vide,
 * ce que donnait la colonne max-w-sm centrée sur un écran large.
 */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const [t, entetes] = await Promise.all([traductions(), headers()]);
  // Les comptes ne servent qu'à l'administration : les joueurs entrent par un pseudo (lib/seo/public.ts).
  const avecCompte = estHoteDAdministration(entetes.get("host"));
  const pitch = [t.connexion.atouts.certitude, t.connexion.atouts.series, t.connexion.atouts.playoffs];
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl items-center gap-16 px-10 pb-10 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="ui-arrivee flex flex-col gap-7">
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              {t.meta.titre}
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
              {t.connexion.accroche}
            </p>
            <ul className="flex flex-wrap gap-3">
              {pitch.map((item) => (
                <li key={item} className="candy-panel px-4 py-2 text-xs font-bold text-muted-foreground">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Sans compte d'abord : l'inscription n'existe pas encore, et c'est
              ici que mène « Jouer » depuis l'accueil public. */}
          <div className="flex flex-col gap-6">
            <section aria-labelledby="sans-compte" className="candy-card p-8">
              <h2 id="sans-compte" className="candy-title mb-5 text-3xl">{t.connexion.sansCompte.titre}</h2>
              <EntreeSansCompte next={next ?? "/"} />
            </section>
            {avecCompte && (
              <section aria-labelledby="avec-compte" className="candy-card p-8">
                <p className="mb-1 text-sm font-bold text-muted-foreground">{t.connexion.sansCompte.ouCompte}</p>
                <h2 id="avec-compte" className="candy-title mb-5 text-2xl">{t.connexion.titre}</h2>
                <LoginForm next={next ?? "/"} />
              </section>
            )}
          </div>
        </div>
      </ViewTransition>
    </>
  );
}
