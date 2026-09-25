import { ViewTransition } from "react";
import { MultiConfig } from "@/components/multi/multi-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function MultiConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  // Mêmes matières que le duel : seul le corpus cg-* est commun à tous les
  // comptes. Les démonstrations ne lisent pas le contenu, même la liste.
  const themes = isDemoUsername(username) ? [] : (await listQuizThemes()).filter((t) => t.slug.startsWith("cg-"));

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            Multijoueur
          </h1>
          <p className="text-sm text-muted-foreground">De deux à huit, les mêmes questions en même temps.</p>
        </div>
        {/* Le format est en tête de la configuration, et c'est lui qui décide
            de la porte — `creerPartieAction` ou `creerPartieMatchAction`. Les
            Playoffs avaient un lien vers leur propre écran ici même ; il disait
            déjà qu'ils n'étaient « pas un mode à part ». `/multi/match` reste
            servi pour les liens directs. */}
        <MultiConfig themes={themes} />
      </div>
    </ViewTransition>
  );
}
