"use client";

import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";

/**
 * D'où viennent les points, terme à terme.
 *
 * Le projecteur n'affichait qu'un total. Or le barème additionne cinq choses
 * et en retranche une sixième : voir « +11 » sans savoir que l'annonce en a
 * rapporté deux et la série un, c'est devoir croire le jeu sur parole. Or tout
 * l'intérêt d'annoncer sa certitude tient à ce qu'on en mesure le prix.
 *
 * Les termes arrivent l'un après l'autre, décalés par leur seul délai
 * d'animation : aucun minuteur, donc rien qui puisse se désynchroniser d'un
 * écran à l'autre — les deux joueurs regardent la même chose au même instant.
 */
const PAS_MS = 190;

interface Terme {
  quoi: string;
  valeur: number;
  /** Un terme qui retranche se lit en rouge, quel que soit son signe apparent. */
  retranche?: boolean;
}

function termesDe(detail: DuelPointsBreakdown): Terme[] {
  const termes: Terme[] = [{ quoi: "base", valeur: detail.base }];
  if (detail.correct) termes.push({ quoi: "bonne réponse", valeur: detail.correctBonus });
  if (detail.confidence) {
    const { emoji, label } = CONFIDENCE_BY_VALUE[detail.confidence];
    termes.push({ quoi: `${emoji} ${label}`, valeur: detail.confidenceBonus });
  }
  if (detail.speedBonus > 0) termes.push({ quoi: "le plus rapide", valeur: detail.speedBonus });
  if (detail.comboBonus > 0) termes.push({ quoi: `série de ${detail.combo}`, valeur: detail.comboBonus });
  if (detail.saignee > 0) {
    termes.push({
      quoi: `${Math.round(detail.retardMs / 1000)} s de retard`,
      valeur: -detail.saignee,
      retranche: true,
    });
  }
  return termes;
}

export function PointsBreakdown({ detail, tone }: { detail: DuelPointsBreakdown; tone: string }) {
  const termes = termesDe(detail);
  const net = detail.points - detail.saignee;

  return (
    <dl className="flex flex-col gap-0.5 text-xs">
      {termes.map((terme, i) => (
        <div
          key={terme.quoi}
          className="duel-rise flex items-baseline justify-between gap-2"
          style={{ animationDelay: `${i * PAS_MS}ms` }}
        >
          <dt className="truncate text-muted-foreground">{terme.quoi}</dt>
          <dd
            className="shrink-0 font-black tabular-nums"
            style={{
              color: terme.retranche || terme.valeur < 0 ? "var(--candy-lose)" : "var(--foreground)",
            }}
          >
            {terme.valeur >= 0 ? "+" : "−"}
            {Math.abs(terme.valeur)}
          </dd>
        </div>
      ))}

      <div
        className="duel-pop mt-1 flex items-baseline justify-between gap-2 border-t-2 border-border pt-1"
        style={{ animationDelay: `${termes.length * PAS_MS}ms` }}
      >
        <dt className="text-muted-foreground">total</dt>
        <dd className="text-xl font-black tabular-nums" style={{ color: tone }}>
          {net >= 0 ? "+" : "−"}
          {Math.abs(net)}
        </dd>
      </div>
    </dl>
  );
}
