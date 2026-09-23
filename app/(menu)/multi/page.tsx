import Link from "next/link";
import { ViewTransition } from "react";
import { MultiCreatePanel, MultiJoinPanel } from "@/components/multi/multi-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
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
        <div className="flex flex-col gap-4">
          <MultiCreatePanel themes={themes} />
          <MultiJoinPanel />

          {/* Un lien, pas une tuile de plus dans Jouer : les Playoffs à
              plusieurs restent une variante de ce mode-ci, pas un cinquième
              mode à part. */}
          <Link
            href="/multi/match"
            transitionTypes={[NAV_FORWARD]}
            className="candy-panel flex items-center gap-3 p-4 transition hover:opacity-80"
          >
            <span className="text-2xl leading-none" aria-hidden="true">🏆</span>
            <span className="flex-1">
              <span className="block text-sm font-black">Jouer des Playoffs à plusieurs</span>
              <span className="block text-xs text-muted-foreground">Meilleur des 3, 5 ou 7 manches, avec le même roster du début à la fin.</span>
            </span>
            <span aria-hidden="true" className="text-muted-foreground">→</span>
          </Link>
        </div>
      </div>
    </ViewTransition>
  );
}
