"use client";

import { PointsBreakdown } from "@/components/quiz/reveal/points-breakdown";
import { avatarEmoji, avatarLabel } from "@/lib/duel/avatars";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_BY_VALUE, type Confidence } from "@/lib/quiz/confidence";

/**
 * Les taches de peinture, écrites en dur plutôt que tirées au sort.
 *
 * Un tirage donnerait une éclaboussure différente à chaque rendu — et le
 * projecteur se rejoue, se met en pause, se reprend. Fixées, les deux joueurs
 * voient la même chose et le retour en arrière ne redessine rien.
 */
const TACHES = [
  { x: 22, y: 30, r: 5.5, d: 0 },
  { x: 74, y: 22, r: 4, d: 90 },
  { x: 52, y: 68, r: 7, d: 60 },
  { x: 14, y: 76, r: 3.2, d: 170 },
  { x: 88, y: 62, r: 4.6, d: 140 },
];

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
  // La série se voit dès qu'elle rapporte, c'est-à-dire à partir de la
  // deuxième bonne réponse d'affilée : en dessous, il n'y a pas de série.
  const serie = showPoints && breakdown && breakdown.comboBonus > 0 ? breakdown.combo : 0;

  return (
    <div
      className={`${side === "left" ? "duel-from-left" : "duel-from-right"} candy-card relative flex flex-col gap-2 overflow-hidden px-5 py-3${verdict ? " duel-washed" : ""}`}
      style={{ borderColor: verdict ?? tone }}
    >
      {/* La peinture du verdict : quelques taches, puis la vague qui recouvre
          la carte entière. La couleur porte plus loin que la capsule seule —
          on sait qui a bon d'un coup d'œil, sans lire. */}
      {verdict && (
        <span
          aria-hidden="true"
          className="duel-wash"
          style={{ ["--duel-verdict" as string]: verdict } as React.CSSProperties}
        >
          {TACHES.map((t) => (
            <i
              key={t.d}
              style={{
                left: `${t.x}%`,
                top: `${t.y}%`,
                width: `${t.r}rem`,
                height: `${t.r}rem`,
                marginLeft: `${-t.r / 2}rem`,
                marginTop: `${-t.r / 2}rem`,
                animationDelay: `${t.d}ms`,
              }}
            />
          ))}
        </span>
      )}

      <div className="relative z-[1] flex items-center gap-3">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-xl"
          style={{ background: tone }}
          title={avatarLabel(avatar)}
          aria-hidden="true"
        >
          {avatarEmoji(avatar)}
        </span>
        <span className="truncate text-lg font-black">{who}</span>
        {/* Le macaron de série, collé de travers comme un autocollant : la
            série se lisait uniquement dans la ligne « série de 3 » du détail,
            noyée entre cinq autres termes, alors que c'est elle qu'on suit
            d'une question à l'autre. */}
        {serie > 0 && (
          <span
            className="duel-pop ml-auto shrink-0 rounded-full border-[3px] px-2.5 py-1 text-sm font-black leading-none"
            style={{
              background: "var(--candy-gold)",
              borderColor: "rgba(0,0,0,0.25)",
              color: "var(--candy-ink)",
              transform: "rotate(-7deg)",
              boxShadow: "0 2px 0 rgba(0,0,0,0.25)",
            }}
            title={`${serie} bonnes réponses d'affilée`}
          >
            🔥 ×{serie}
          </span>
        )}
      </div>

      {/* La certitude, à la taille de la question.
          Elle tenait dans une pastille de onze pixels au coin du panneau,
          alors que c'est elle que le duel met en jeu : ce qu'on a osé
          annoncer avant de savoir. Elle occupe donc une ligne à elle, au même
          corps que l'énoncé, et sa place est tenue dès le départ pour que son
          arrivée ne décale pas la réponse en dessous. */}
      <div className="relative z-[1] flex min-h-12 items-center gap-3">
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

      {/* La capsule se pose dès que la réponse s'affiche : c'est le temps où
          l'on ne sait pas encore. Elle ne se remplit plus elle-même — la carte
          entière porte désormais le verdict, et deux vagues de couleur l'une
          dans l'autre se marchaient dessus. La hauteur est réservée avant même
          son arrivée, sinon tout se décalerait. */}
      <div className="relative z-[1] flex min-h-12 items-center">
        {showChoice && (
          <p className="duel-capsule w-full px-4 py-2 text-center text-lg font-black leading-snug">
            <span>{choice ? `« ${choice} »` : "Pas de réponse"}</span>
          </p>
        )}
      </div>

      {/* Le détail plutôt qu'un total : le barème additionne cinq termes et
          en retranche un sixième, et « +11 » sans le détail se croit sans se
          vérifier. La place est réservée d'avance pour que son arrivée ne
          décale pas les colonnes. */}
      <div className="relative z-[1] mt-auto min-h-20">
        {showPoints && breakdown ? (
          // Sur une carte peinte, la couleur du joueur ne se lit plus : le
          // cyan sur le vert et le rose sur le rouge sont deux façons de ne
          // pas être vu. Le total passe donc au blanc, comme le reste.
          <PointsBreakdown detail={breakdown} tone={verdict ? "#fff" : tone} />
        ) : (
          <p className="text-xs text-muted-foreground">
            {showChoice && answeredMs !== null ? `Répondu en ${(answeredMs / 1000).toFixed(1)} s` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
