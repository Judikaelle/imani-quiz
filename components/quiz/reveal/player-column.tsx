"use client";

import { PointsBreakdown } from "@/components/quiz/reveal/points-breakdown";
import { avatarEmoji, avatarLabel } from "@/lib/duel/avatars";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_BY_VALUE, type Confidence } from "@/lib/quiz/confidence";

/**
 * Le panneau d'un joueur pendant le projecteur.
 *
 * Il se remplit au fil des temps — la mise, puis la réponse, puis les points —
 * et ne se vide jamais. C'est tout l'écart avec la version précédente, où
 * chaque chapitre prenait la vedette au centre puis était rétrogradé en
 * pastille : on voyait l'information en grand, puis elle filait se ranger, et
 * il fallait la relire ailleurs pour comparer les deux joueurs. Ici les deux
 * colonnes se lisent côte à côte, du début à la fin de la question.
 */
export function PlayerColumn({
  who,
  avatar,
  tone,
  side,
  stake,
  choice,
  correct,
  answeredMs,
  breakdown,
  showStake,
  showChoice,
  showPoints,
}: {
  who: string;
  avatar: string | null;
  tone: string;
  side: "left" | "right";
  stake: Confidence | null;
  choice: string | null;
  correct: boolean | null;
  answeredMs: number | null;
  breakdown: DuelPointsBreakdown | null;
  showStake: boolean;
  showChoice: boolean;
  showPoints: boolean;
}) {
  const verdict = correct === null ? null : correct ? "var(--candy-win)" : "var(--candy-lose)";

  return (
    <div
      className={`${side === "left" ? "duel-from-left" : "duel-from-right"} candy-card flex flex-col gap-3 px-5 py-4`}
      style={{ borderColor: tone }}
    >
      <div className="flex items-center gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-xl"
          style={{ background: tone }}
          title={avatarLabel(avatar)}
          aria-hidden="true"
        >
          {avatarEmoji(avatar)}
        </span>
        <span className="truncate text-lg font-black">{who}</span>
      </div>

      {/* La certitude, à la taille de la question.
          Elle tenait dans une pastille de onze pixels au coin du panneau,
          alors que c'est elle que le duel met en jeu : ce qu'on a osé
          annoncer avant de savoir. Elle occupe donc une ligne à elle, au même
          corps que l'énoncé, et sa place est tenue dès le départ pour que son
          arrivée ne décale pas la réponse en dessous. */}
      <div className="flex min-h-14 items-center gap-3">
        {showStake && stake && (
          <>
            <span className="duel-pop text-4xl leading-none" aria-hidden="true">
              {CONFIDENCE_BY_VALUE[stake].emoji}
            </span>
            <span className="duel-rise text-xl font-black leading-tight sm:text-2xl" style={{ color: "var(--candy-gold)" }}>
              {CONFIDENCE_BY_VALUE[stake].label}
            </span>
          </>
        )}
      </div>

      {/* La capsule se pose dès que la réponse s'affiche, vide et bordée de
          gris : c'est le temps où l'on ne sait pas encore. Elle ne se remplit
          qu'au temps suivant, celui de la bonne réponse. La hauteur est
          réservée avant même son arrivée, sinon tout se décalerait. */}
      <div className="flex min-h-12 items-center">
        {showChoice && (
          <p
            className={`duel-capsule w-full px-4 py-2 text-center text-lg font-black leading-snug${verdict ? " duel-capsule--verdict" : ""}`}
            style={verdict ? ({ ["--duel-verdict" as string]: verdict } as React.CSSProperties) : undefined}
          >
            <span>{choice ? `« ${choice} »` : "Pas de réponse"}</span>
          </p>
        )}
      </div>

      {/* Le détail plutôt qu'un total : le barème additionne cinq termes et
          en retranche un sixième, et « +11 » sans le détail se croit sans se
          vérifier. La place est réservée d'avance pour que son arrivée ne
          décale pas les colonnes. */}
      <div className="mt-auto min-h-20">
        {showPoints && breakdown ? (
          <PointsBreakdown detail={breakdown} tone={tone} />
        ) : (
          <p className="text-xs text-muted-foreground">
            {showChoice && answeredMs !== null ? `Répondu en ${(answeredMs / 1000).toFixed(1)} s` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
