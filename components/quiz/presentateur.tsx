"use client";

import { FigureSvg } from "@/components/figure/figure";
import { decalageDeVie, encoderFigure, type Figure } from "@/lib/figure/figure";
import { repliqueDu, type Situation } from "@/lib/quiz/presentateur";

/**
 * Le présentateur, sous la question pendant qu'elle s'écrit : sa figure, et
 * une bulle — voir lib/quiz/presentateur.ts.
 *
 * La bulle reprend à chaque réplique (`key`) : elle se pose de nouveau quand
 * la lecture finit et que les réponses arrivent, et c'est ce qui dit qu'il
 * parle encore.
 */
export function Presentateur({
  figure,
  graine,
  rang,
  situation,
}: {
  figure: Figure;
  graine: string;
  /** La question en cours : sa réplique change d'une question à l'autre. */
  rang: number;
  situation: Situation;
}) {
  const replique = repliqueDu(graine, rang, situation);
  return (
    <div className="flex items-end justify-center gap-5 py-3" data-presentateur={situation} data-figure={encoderFigure(figure)}>
      <FigureSvg figure={figure} className="size-24 shrink-0" vivante decalage={decalageDeVie(graine)} />
      <p key={replique} className="bulle-du-presentateur ui-arrivee mb-10 text-lg font-black sm:text-xl">
        {replique}
      </p>
    </div>
  );
}
