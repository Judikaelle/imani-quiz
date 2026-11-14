"use client";

import { useTween } from "@/components/quiz/use-count-up";
import type { CompteDesJustes } from "@/lib/reveal/comptes";

/**
 * The two totals, big and in each player's colour, ticking up as points land.
 *
 * Et, sous chacun, COMBIEN DE RÉPONSES JUSTES. Le total est pondéré par la
 * mise — 23 contre 21 ne dit pas qui a trouvé le plus de réponses, et c'est
 * pourtant la première chose qu'on se demande. Ce chiffre n'existait qu'au
 * récapitulatif, l'écran d'après.
 *
 * Il ne compte que les questions déjà révélées (voir lib/reveal/comptes.ts) :
 * ailleurs il dirait le résultat d'une question que le projecteur fait encore
 * attendre.
 */
export function ScoreBoard({
  mine,
  theirs,
  me,
  them,
  gainedMine,
  gainedTheirs,
  showGains,
  justesMine,
  justesTheirs,
}: {
  mine: number;
  theirs: number;
  me: string;
  them: string;
  gainedMine: number;
  gainedTheirs: number;
  showGains: boolean;
  /** Les réponses justes de chacun, sur ce qui est révélé. `null` tant qu'il n'y a rien à compter. */
  justesMine?: CompteDesJustes | null;
  justesTheirs?: CompteDesJustes | null;
}) {
  const myScore = useTween(mine);
  const theirScore = useTween(theirs);

  const side = (
    label: string,
    value: number,
    gained: number,
    color: string,
    align: "left" | "right",
    justes: CompteDesJustes | null | undefined,
  ) => (
    <div className={`flex-1 ${align === "right" ? "text-right" : ""}`}>
      <p className="text-[0.7em] font-black uppercase tracking-[0.2em]" style={{ color }}>
        {label}
      </p>
      <p className="relative inline-block">
        <span className="text-[3em] font-black leading-none tabular-nums sm:text-[3.75em]" style={{ color }}>
          {value}
        </span>
        {showGains && gained > 0 && (
          <span
            className={`duel-gain absolute -top-1 ${align === "right" ? "-left-11" : "-right-11"} text-[1.25em] font-black leading-[1.4]`}
            style={{ color: "var(--candy-win-texte)" }}
          >
            +{gained}
          </span>
        )}
      </p>
      {justes && justes.sur > 0 && (
        <p className="text-[0.75em] font-black leading-none tabular-nums" style={{ color }}>
          {justes.justes}/{justes.sur}{" "}
          <span className="text-[0.75em] font-bold text-muted-foreground">
            juste{justes.justes > 1 ? "s" : ""}
          </span>
        </p>
      )}
    </div>
  );

  return (
    <div className="flex items-end gap-3">
      {side(me, myScore, gainedMine, "var(--candy-p1)", "left", justesMine)}
      <span className="pb-3 text-[1.25em] font-black leading-[1.4] text-muted-foreground">·</span>
      {side(them, theirScore, gainedTheirs, "var(--candy-p2)", "right", justesTheirs)}
    </div>
  );
}
