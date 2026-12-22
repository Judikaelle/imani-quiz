import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { MultiPlay } from "@/components/multi/multi-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { redirectionDeSalle } from "@/lib/multi/garde-salle";
import { partiePourJoueur } from "@/lib/multi/salle";
import { matieresDuSalon } from "@/lib/quiz/matieres-du-salon";
import { navTransition } from "@/lib/nav/transition";

/**
 * La salle d'une partie à plusieurs.
 *
 * La garde d'appartenance et de mode passe avant le rendu, comme pour la
 * royale : un inconnu à la salle repart vers /multi, et une royale ouverte par
 * le code du Multijoueur vers son propre écran. Voir lib/multi/garde-salle.ts.
 */
export default async function MultiRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null;
  const ailleurs = redirectionDeSalle(await partiePourJoueur(getDuelDb(), id, username), "multi", id);
  if (ailleurs) redirect(ailleurs);
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        {/* La clé : « Rejouer » mène d'une partie à la suivante sans démonter la page, et
            rien de la partie finie (son état, son projecteur quitté) ne doit y passer. */}
        <MultiPlay key={id} partieId={id} username={username} themes={await matieresDuSalon()} />
      </ViewTransition>
    </>
  );
}
