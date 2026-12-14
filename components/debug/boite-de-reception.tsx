import Link from "next/link";
import type { QuestionTrouvee } from "@/lib/debug/questions";
import type { Retour } from "@/lib/retours/retours";
import type { QuestionSignalee } from "@/lib/signalements/queries";
import { Retours } from "./retours";
import { ARelire, Signalements } from "./signalements";

export type VueDeLaBoite = "a-traiter" | "traites" | "a-relire";

/**
 * Debug › Boîte de réception : ce que les joueurs nous envoient — les
 * questions signalées et les retours —, à traiter d'abord, puis traité. Les
 * « à relire » de Hyphe y gardent leur vue : ce ne sont pas des joueurs,
 * mais c'est la même file de lecture.
 */
export function BoiteDeReception({
  vue,
  signalements,
  retours,
  aTraiter,
  aRelire,
  compteARelire,
  page,
}: {
  vue: VueDeLaBoite;
  signalements: QuestionSignalee[];
  retours: Retour[];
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
    <div className="flex flex-col gap-6">
      <nav aria-label="Vue de la boîte de réception" className="flex flex-wrap gap-2">
        {vues.map(([id, label]) => (
          <Link
            key={id}
            href={`/debug?onglet=boite${id === "a-traiter" ? "" : `&vue=${id}`}`}
            aria-current={vue === id ? "page" : undefined}
            className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
            style={
              vue === id
                ? { background: "var(--accent)", borderColor: "var(--candy-magic)", color: "var(--foreground)" }
                : { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
            }
          >
            {label}
          </Link>
        ))}
      </nav>

      {vue === "a-relire" ? (
        <ARelire questions={aRelire?.questions ?? []} total={aRelire?.total ?? 0} pages={aRelire?.pages ?? 1} page={page} />
      ) : (
        <>
          <section>
            <h2 className="mb-3 text-xl font-black">Signalements</h2>
            <Signalements questions={signalements} traitees={vue === "traites"} />
          </section>
          <section>
            <h2 className="mb-3 text-xl font-black">Retours</h2>
            <Retours retours={retours} vue={vue} />
          </section>
        </>
      )}
    </div>
  );
}
