import { ViewTransition } from "react";
import { RoyaleConfig } from "@/components/royale/royale-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { plafondDe } from "@/lib/multi/regles";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

/**
 * L'écran de configuration du Battle Royale.
 *
 * SANS TUILE DANS LE MENU, et ça ne coûte rien : le Duel le prouve — ses deux
 * écrans de configuration restent servis sous `app/(menu)/duel/`, et il a suffi
 * de les retirer de `MODES_DE_JEU`. La royale vit donc à `/royale` aussi
 * longtemps qu'on veut, joignable par un lien direct, le temps qu'elle mérite
 * sa place dans le menu.
 */
export default async function RoyaleConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  // Mêmes matières que le duel et le Multijoueur : seul le corpus cg-* est
  // commun à tous les comptes. Les démonstrations ne lisent pas le contenu,
  // même la liste.
  const themes = isDemoUsername(username) ? [] : (await listQuizThemes()).filter((t) => t.slug.startsWith("cg-"));

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-lose)" }}>
            Battle Royale
          </h1>
          <p className="text-sm text-muted-foreground">
            Jusqu&rsquo;à {plafondDe("royale")} à table. Une erreur coûte une vie, le silence aussi. Le dernier debout
            gagne.
          </p>
        </div>
        <RoyaleConfig themes={themes} />
      </div>
    </ViewTransition>
  );
}
