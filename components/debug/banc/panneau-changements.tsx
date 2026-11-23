"use client";

import { differences, remettre } from "@/lib/reveal/difference";
import type { ReglageReveal } from "@/lib/reveal/reglage";

/**
 * Ce qu'on a changé, et de quoi en défaire un seul.
 *
 * Une soirée de réglage, c'est quatre-vingts curseurs qu'on peut tourner et
 * une dizaine qu'on a tournés. Au bout d'une heure la question n'est plus « où
 * est le réglage » mais « qu'est-ce que j'ai touché » — et la seule réponse
 * était de relire le diff du fichier APRÈS l'avoir enregistré, c'est-à-dire
 * après s'être engagé.
 *
 * Deux gestes, et le second est celui qui manquait : voir son travail d'un
 * coup d'œil, et remettre UNE valeur sans défaire les autres. « Tout remettre »
 * existait déjà et coûtait la soirée.
 */
export function PanneauChangements({
  reference,
  reglage,
  onChange,
  onToutRemettre,
}: {
  /** Le profil chargé, celui contre lequel on se compare. */
  reference: ReglageReveal;
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  onToutRemettre: () => void;
}) {
  const vus = differences(reference, reglage);

  if (vus.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-black">Rien de changé</h2>
        <p className="text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
          Le réglage en cours est celui du profil chargé. Tourne un curseur, et ce qui aura bougé
          s&apos;écrira ici — avec de quoi le remettre, un par un.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-black">
          {vus.length} réglage{vus.length > 1 ? "s" : ""} changé{vus.length > 1 ? "s" : ""}
        </h2>
        <button
          type="button"
          onClick={onToutRemettre}
          className="shrink-0 rounded-lg border-2 border-border bg-card px-2 py-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-bold text-muted-foreground"
        >
          tout remettre
        </button>
      </div>

      <ul className="flex flex-col gap-1.5">
        {vus.map((d) => (
          <li key={d.chemin} className="flex items-center gap-2 rounded-lg border-2 border-border bg-card px-2.5 py-1.5">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs font-bold">{d.nom}</span>
              {d.ou && <span className="truncate text-[calc(0.65rem*var(--echelle-texte,1))] text-muted-foreground">{d.ou}</span>}
            </span>
            <span className="shrink-0 text-right font-mono text-[calc(0.65rem*var(--echelle-texte,1))] leading-tight">
              <span className="block text-muted-foreground line-through">{d.avant}</span>
              <span className="block" style={{ color: "var(--candy-gold)" }}>
                {d.apres}
              </span>
            </span>
            {/* Le catalogue des macarons ne se remet pas d'ici : c'est une
                liste, pas une valeur, et son panneau la défait bien mieux. */}
            {d.chemin !== "macarons" && (
              <button
                type="button"
                onClick={() => onChange(remettre(reference, reglage, d.chemin))}
                title={`Remettre ${d.nom} à ${d.avant}`}
                aria-label={`Remettre ${d.nom}${d.ou ? ` — ${d.ou}` : ""} à ${d.avant}`}
                className="shrink-0 rounded border-2 border-border px-1.5 py-0.5 text-[calc(0.6rem*var(--echelle-texte,1))] font-bold text-muted-foreground"
              >
                ↩
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
