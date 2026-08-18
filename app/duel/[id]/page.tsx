import { DuelPlay } from "@/components/quiz/duel-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";

export default async function DuelRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  // proxy.ts already guarantees a valid session for every route — this is
  // just narrowing the type for DuelPlay's props.
  if (!username) return null;
  return (
    <>
      <DuelStage />
      <DuelPlay duelId={id} username={username} />
    </>
  );
}
