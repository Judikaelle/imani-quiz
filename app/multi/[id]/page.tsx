import { ViewTransition } from "react";
import { MultiPlay } from "@/components/multi/multi-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";

export default async function MultiRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null;
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <MultiPlay partieId={id} username={username} />
      </ViewTransition>
    </>
  );
}
