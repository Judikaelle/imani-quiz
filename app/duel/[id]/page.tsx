import { ViewTransition } from "react";
import { DuelPlay } from "@/components/quiz/duel-play";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { peutDebugger } from "@/lib/debug/acces";
import { navTransition } from "@/lib/nav/transition";

export default async function DuelRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ debug?: string; recap?: string }>;
}) {
  const { id } = await params;
  const { debug, recap } = await searchParams;
  const username = await getSessionUsername();
  // proxy.ts already guarantees a valid session for every route — this is
  // just narrowing the type for DuelPlay's props.
  if (!username) return null;
  // Le chrono de mise au point, seulement sur une partie ouverte depuis le
  // mode debug — et seulement pour un compte qui y a droit. La garde est ici
  // plutôt que dans le composant : l'adresse se tape à la main.
  const peutVoirLeDebug = peutDebugger(username);
  const chronoDebug = debug === "1" && peutVoirLeDebug;
  // Même garde pour l'ouverture directe sur le récapitulatif : elle saute le
  // projecteur, ce qu'un joueur ne doit pas pouvoir faire à l'autre en lui
  // envoyant une adresse.
  const recapDirect = recap === "1" && peutVoirLeDebug;
  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <DuelPlay duelId={id} username={username} chronoDebug={chronoDebug} recapDirect={recapDirect} />
      </ViewTransition>
    </>
  );
}
