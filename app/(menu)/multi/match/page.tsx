import { ViewTransition } from "react";
import { MultiConfig } from "@/components/multi/multi-create-join";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { figureDuCompte } from "@/lib/figure/compte";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

/**
 * Les Playoffs par leur adresse directe : l'écran Multijoueur, ouvert sur un
 * BO3. Il avait sa propre configuration, restée en arrière quand le format est
 * monté sur `/multi` ; deux écrans pour un même réglage finissent par diverger.
 */
export default async function MultiMatchConfigPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  const [themes, avatar] = await Promise.all([
    isDemoUsername(username) ? [] : listQuizThemes().then((ts) => ts.filter((t) => t.slug.startsWith("cg-"))),
    figureDuCompte(getDuelDb(), username),
  ]);

  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-5xl px-6 pb-10 pt-20 sm:px-10">
        <MultiConfig themes={themes} moi={{ joueur: username, avatar }} formatInitial={3} />
      </div>
    </ViewTransition>
  );
}
