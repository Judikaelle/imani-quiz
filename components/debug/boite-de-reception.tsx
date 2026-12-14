import type { QuestionTrouvee } from "@/lib/debug/questions";
import type { ElementDeLaFile } from "@/lib/debug/tableau";
import { EnTete, Pastilles } from "./coque";
import { FileATraiter } from "./file-a-traiter";
import { ARelire } from "./signalements";

export type VueDeLaBoite = "a-traiter" | "traites" | "a-relire";

/**
 * Debug › À traiter : ce que les joueurs nous envoient — les questions
 * signalées et les retours, mêlés en une file (lib/debug/tableau.ts) —, à
 * traiter d'abord, puis traité. Les « à relire » de Hyphe y gardent leur
 * vue : ce ne sont pas des joueurs, mais c'est la même file de lecture.
 */
export function BoiteDeReception({
  vue,
  file,
  aTraiter,
  aRelire,
  compteARelire,
  page,
}: {
  vue: VueDeLaBoite;
  file: ElementDeLaFile[];
  aTraiter: { signalements: number; retours: number };
  aRelire: { questions: QuestionTrouvee[]; total: number; pages: number } | null;
  compteARelire: number;
  page: number;
}) {
  const vues = [
    ["a-traiter", `À traiter · ${aTraiter.signalements + aTraiter.retours}`],
    ["traites", "Traités"],
    ["a-relire", `À relire · ${compteARelire}`],
  ] as const;
  return (
    <>
      <EnTete titre="À traiter">
        Les questions signalées en partie et les retours envoyés depuis le jeu, le plus récent en tête. « À relire » : ce que la relecture automatique de Hyphe
        n’a pas su confirmer.
      </EnTete>
      <Pastilles
        label="Vue de la boîte de réception"
        items={vues.map(([id, label]) => ({ href: `/debug?onglet=boite${id === "a-traiter" ? "" : `&vue=${id}`}`, label, actif: vue === id }))}
      />

      {vue === "a-relire" ? (
        <ARelire questions={aRelire?.questions ?? []} total={aRelire?.total ?? 0} pages={aRelire?.pages ?? 1} page={page} />
      ) : (
        <FileATraiter
          complet
          titre={vue === "traites" ? "Traités" : "À traiter"}
          elements={file}
          vide={vue === "traites" ? "Rien de traité pour l’instant." : "Rien à traiter : aucun signalement ni retour en attente."}
        />
      )}
    </>
  );
}
