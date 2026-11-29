import { ViewTransition } from "react";
import { ChoixDeLaLangue } from "@/components/i18n/choix-de-la-langue";
import { LoginForm } from "@/components/auth/login-form";
import { DuelStage } from "@/components/quiz/duel-stage";
import { navTransition } from "@/lib/nav/transition";

/**
 * L'écran de connexion, en deux colonnes.
 *
 * Le titre et ce que le jeu promet à gauche, le formulaire à droite : une
 * façade de lanceur plutôt qu'un champ de saisie flottant au milieu du vide,
 * ce que donnait la colonne max-w-sm centrée sur un écran large.
 */
const PITCH = ["Certitude à 5 niveaux", "Séries et bonus de vitesse", "Playoffs BO3, BO5, BO7"];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl items-center gap-16 px-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="ui-arrivee flex flex-col gap-7">
            <p className="text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
              Quiz en duel · à deux
            </p>
            <h1 className="candy-title ui-arrivee text-6xl leading-[0.9] sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
              Tricky Quiz
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-muted-foreground">
              Même question, deux écrans. Mise sur ta certitude, garde ta série en vie, et découvre les points au
              projecteur.
            </p>
            <ul className="flex flex-wrap gap-3">
              {PITCH.map((item) => (
                <li key={item} className="candy-panel px-4 py-2 text-xs font-bold text-muted-foreground">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="candy-card p-8">
            <h2 className="candy-title mb-1 text-3xl">Connexion</h2>
            <p className="mb-7 text-xs text-muted-foreground">
              Pas d&apos;inscription — deux comptes, plus le compte de démonstration.
            </p>
            <LoginForm next={next ?? "/"} />
          </div>
          <div className="lg:col-start-2">
            <ChoixDeLaLangue compact />
          </div>
        </div>
      </ViewTransition>
    </>
  );
}
