import { ViewTransition } from "react";
import { MultiMatchPlay } from "@/components/multi/multi-match-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { matieresDuSalon } from "@/lib/quiz/matieres-du-salon";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function MultiMatchRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null;

  const [themes, auSalon] = await Promise.all([listQuizThemes(), matieresDuSalon(username)]);
  const themeNames = Object.fromEntries(themes.map((t) => [t.slug, t.name]));

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <MultiMatchPlay matchId={id} username={username} themeNames={themeNames} themes={auSalon} />
      </ViewTransition>
    </>
  );
}
