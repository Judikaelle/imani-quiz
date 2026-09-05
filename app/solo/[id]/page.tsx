import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { SoloPlay } from "@/components/solo/solo-play";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { lireSeance } from "@/lib/solo/queries";

export default async function SoloPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null;

  // Une séance n'appartient qu'à qui la joue : `lireSeance` filtre sur le
  // compte, et une séance d'un autre est introuvable plutôt qu'interdite.
  const etat = await lireSeance(id, username);
  if (!etat) notFound();

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <SoloPlay etat={etat} />
      </ViewTransition>
    </>
  );
}
