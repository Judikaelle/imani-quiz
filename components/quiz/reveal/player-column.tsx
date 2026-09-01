"use client";

import { avatarEmoji, avatarLabel } from "@/lib/duel/avatars";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { CONFIDENCE_BY_VALUE, type Confidence } from "@/lib/quiz/confidence";

/**
 * Les taches de peinture de la capsule, écrites en dur plutôt que tirées.
 *
 * Un tirage donnerait une éclaboussure différente à chaque rendu — et le
 * projecteur se rejoue, se met en pause, se reprend. Fixées, les deux joueurs
 * voient la même chose et le retour en arrière ne redessine rien. Les tailles
 * sont calées sur une capsule d'une quarantaine de pixels de haut.
 */
const TACHES = [
  { x: 18, y: 40, r: 2.4, d: 0 },
  { x: 68, y: 25, r: 1.9, d: 90 },
  { x: 45, y: 70, r: 3.1, d: 60 },
  { x: 88, y: 55, r: 2.1, d: 150 },
];

/**
 * Le panneau d'un joueur pendant le projecteur.
 *
 * Il se remplit au fil des temps — la mise, puis la réponse — et ne se vide
 * jamais. C'est tout l'écart avec la version où chaque chapitre prenait la
 * vedette au centre puis était rétrogradé en pastille : on voyait
 * l'information en grand, puis elle filait se ranger, et il fallait la relire
 * ailleurs pour comparer les deux joueurs.
 *
 * Le décompte des points, lui, n'est plus ici : il tenait dans la même carte
 * que la réponse et la certitude, si bien que trois choses de nature
 * différente se disputaient six centimètres. Il a son panneau (voir
 * components/quiz/reveal/decompte.tsx), sous les colonnes, où il a la place
 * de se lire.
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
      className={`${side === "left" ? "duel-from-left" : "duel-from-right"} candy-card flex flex-col gap-2 px-5 py-3`}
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
        {/* Le macaron de série, collé de travers comme un autocollant : la
            série se lisait uniquement dans une ligne du décompte, noyée entre
            cinq autres, alors que c'est elle qu'on suit d'une question à
            l'autre. */}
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
          annoncer avant de savoir. Elle occupe donc une ligne à elle, et sa
          place est tenue dès le départ pour que son arrivée ne décale pas la
          réponse en dessous. */}
      <div className="flex min-h-12 items-center gap-3">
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

      {/* La capsule se pose dès que la réponse s'affiche, bordée de gris :
          c'est le temps où l'on ne sait pas encore. Elle ne se peint qu'au
          temps suivant, celui de la bonne réponse. La hauteur est réservée
          avant même son arrivée, sinon tout se décalerait. */}
      <div className="flex min-h-12 items-center">
        {showChoice && (
          <p
            className={`duel-capsule w-full px-4 py-2 text-center text-lg font-black leading-snug${verdict ? " duel-capsule--verdict" : ""}`}
            style={verdict ? ({ ["--duel-verdict" as string]: verdict } as React.CSSProperties) : undefined}
          >
            {verdict && (
              <span aria-hidden="true" className="duel-wash">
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
            <span className="duel-texte">{choice ? `« ${choice} »` : "Pas de réponse"}</span>
          </p>
        )}
      </div>

      <p className="mt-auto min-h-4 text-xs text-muted-foreground">
        {showChoice && answeredMs !== null ? `Répondu en ${(answeredMs / 1000).toFixed(1)} s` : ""}
      </p>
    </div>
  );
}
