"use client";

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
        {/* La place de la pastille est tenue dès le départ : la voir
            apparaître ne doit pas décaler le nom. */}
        <span className="ml-auto min-h-6 text-right text-[0.7rem] font-black">
          {showStake && stake && (
            <span className="duel-pop inline-flex items-center gap-1 rounded-full px-2 py-1" style={{ background: "var(--accent)", color: "var(--candy-gold)" }}>
              <span aria-hidden="true">{CONFIDENCE_BY_VALUE[stake].emoji}</span>
              {CONFIDENCE_BY_VALUE[stake].label}
            </span>
          )}
        </span>
      </div>

      <p className="duel-rise min-h-8 text-xl font-black leading-snug" style={{ color: verdict ?? "var(--foreground)" }}>
        {showChoice ? (choice ? `« ${choice} »` : "Pas de réponse") : ""}
      </p>

      <div className="mt-auto flex items-baseline justify-between text-xs text-muted-foreground">
        <span>{showChoice && answeredMs !== null ? `Répondu en ${(answeredMs / 1000).toFixed(1)} s` : ""}</span>
        <span className="text-base font-black tabular-nums" style={{ color: showPoints && breakdown ? tone : "var(--muted-foreground)" }}>
          {showPoints ? `+${breakdown?.points ?? 0}` : ""}
        </span>
      </div>
    </div>
  );
}
