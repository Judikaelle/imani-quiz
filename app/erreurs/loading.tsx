import { DuelStage } from "@/components/quiz/duel-stage";
import { LoadingScreen } from "@/components/ui/loading-screen";

// Ces pages posent elles-mêmes le décor : sans lui ici, l'attente se ferait
// sur un fond nu, puis les blobs apparaîtraient d'un coup.
export default function Loading() {
  return (
    <>
      <DuelStage />
      <LoadingScreen />
    </>
  );
}
