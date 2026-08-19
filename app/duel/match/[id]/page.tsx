import { ViewTransition } from "react";
import { DuelMatchPlay } from "@/components/quiz/duel-match-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

export default async function DuelMatchRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  // proxy.ts already guarantees a valid session for every route — this is
  // just narrowing the type for DuelMatchPlay's props.
  if (!username) return null;

  const themes = await listQuizThemes();
  const themeNames = Object.fromEntries(themes.map((t) => [t.slug, t.name]));

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <DuelMatchPlay matchId={id} username={username} themeNames={themeNames} />
      </ViewTransition>
    </>
  );
}
