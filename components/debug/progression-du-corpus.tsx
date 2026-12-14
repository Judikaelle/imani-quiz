import Link from "next/link";
import { type Etape, ETAPE_LABELS, ETAPES, type Progression } from "@/lib/debug/progression";

/**
 * Debug › Corpus : où en est le traitement des questions, étape par étape
 * (lib/debug/progression.ts), et un lien vers ce qui reste à chacune.
 */

const TON: Record<Etape, string> = {
  astuce: "var(--candy-gold)",
  information: "var(--candy-p2)",
  dessin: "var(--candy-magic)",
  test: "var(--candy-win)",
};

const EXPLICATION: Record<Etape, string> = {
  astuce: "une astuce de 100 caractères au plus, ou un lot qui a décidé qu'aucune ne s'y prête",
  information: "une explication pour « le savais-tu »",
  dessin: "parmi celles qu'un lot d'astuces a jugé utile de dessiner",
  test: "« Vérifiée à la main » dans cette page",
};

const pourcent = (n: number, sur: number) => (sur ? Math.floor((n / sur) * 100) : 100);

function Barre({ faites, total, ton, nom }: { faites: number; total: number; ton: string; nom: string }) {
  const p = pourcent(faites, total);
  return (
    <div
      role="progressbar"
      aria-label={nom}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={faites}
      aria-valuetext={`${faites} sur ${total}, ${p} %`}
      className="h-3 w-full overflow-hidden rounded-full border-2 border-border bg-card"
    >
      <div className="h-full rounded-full" style={{ width: `${(faites / Math.max(1, total)) * 100}%`, background: ton }} />
    </div>
  );
}

export function ProgressionDuCorpus({ progression, reste }: { progression: Progression; reste: Etape | null }) {
  const { questions, completes, etapes } = progression;
  return (
    <section data-progression-du-corpus="">
      <h2 className="mb-1 text-[15px] font-semibold">La progression</h2>
      <p className="mb-3 text-xs text-muted-foreground">
        Les questions de culture générale, étape par étape. « Reste » ouvre la liste de ce qui manque, ci-dessous.
      </p>
      <div className="candy-panel flex flex-col gap-4 px-5 py-4">
        <div>
          <p className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-black">Complètement traitées</span>
            <span className="text-sm tabular-nums">
              <span className="font-black">{completes}</span> / {questions} · {pourcent(completes, questions)} %
            </span>
          </p>
          <Barre faites={completes} total={questions} ton="var(--candy-win)" nom="Questions complètement traitées" />
          <p className="mt-1 text-xs text-muted-foreground">Rien ne leur manque, à aucune des quatre étapes.</p>
        </div>

        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {ETAPES.map((e) => {
            const { faites, restantes } = etapes[e];
            const total = faites + restantes.length;
            return (
              <li key={e} data-etape={e}>
                <p className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-black">{ETAPE_LABELS[e]}</span>
                  <span className="tabular-nums">
                    {faites} / {total} · {pourcent(faites, total)} %
                    {restantes.length > 0 && (
                      <Link
                        href={reste === e ? "/debug?onglet=contenu" : `/debug?onglet=contenu&reste=${e}`}
                        aria-current={reste === e ? "true" : undefined}
                        className={`ml-3 font-bold underline ${reste === e ? "text-[var(--candy-gold)]" : "text-[var(--candy-magic)]"}`}
                      >
                        {reste === e ? "✕ " : ""}reste {restantes.length} ›
                      </Link>
                    )}
                  </span>
                </p>
                <Barre faites={faites} total={total} ton={TON[e]} nom={ETAPE_LABELS[e]} />
                <p className="mt-1 text-xs text-muted-foreground">{EXPLICATION[e]}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
