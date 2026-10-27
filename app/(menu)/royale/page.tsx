import { ViewTransition } from "react";
import { RoyaleConfig } from "@/components/royale/royale-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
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
      <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-10 pt-20 sm:px-10">
        <RoyaleConfig themes={themes} />
      </div>
    </ViewTransition>
  );
}
