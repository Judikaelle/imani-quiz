"use client";

import { formatSeconds } from "@/components/quiz/reveal/format";

/**
 * La frise des temps — une seule, partagée : plus à gauche veut dire plus tôt,
 * et les deux joueurs se comparent d'un regard.
 *
 * Le projecteur s'arrête maintenant dessus quand les deux ont juste (voir
 * withTimelineStep dans lib/duel/reveal-script.ts), parce que c'est le seul
 * cas où le chrono décide de quelque chose : le point de vitesse. Il tombait
 * jusqu'ici dans le décompte des points sans qu'on ait vu d'où il venait. Les
 * marqueurs partent donc de zéro et courent jusqu'à leur temps — le trajet dit
 * qui menait, et de combien, ce qu'un point posé ne dit pas.
 */
export function TimeDuel({
  myMs,
  theirMs,
  limitMs,
  me,
  them,
  vainqueur,
}: {
  myMs: number;
  theirMs: number;
  limitMs: number;
  me: string;
  them: string;
  /** Qui empoche le point de vitesse ; personne à égalité de temps. */
  vainqueur?: string | null;
}) {
  const span = Math.max(limitMs, myMs, theirMs, 1);
  const gap = Math.abs(myMs - theirMs);
  const premier = myMs <= theirMs ? me : them;
  const marks = [
    { who: me, ms: myMs, color: "var(--candy-p1)" },
    { who: them, ms: theirMs, color: "var(--candy-p2)" },
  ];

  return (
    <div className="duel-drop candy-card px-5 py-2.5">
      <p className="mb-2 text-center text-[0.7rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
        À quel moment vous avez répondu
      </p>
      <div className="mb-1 flex justify-between text-[0.65rem] tabular-nums text-muted-foreground">
        <span>0 s</span>
        <span>{formatSeconds(span)} — fin du chrono</span>
      </div>
      {/* Une piste plus haute qu'une frise de service : c'est ici que le
          projecteur s'arrête, pas une note de bas de page. */}
      <div className="relative h-4 rounded-full border-[3px] border-foreground/10 bg-accent">
        {marks.map((m, i) => (
          <span
            key={m.who}
            className="duel-course absolute top-1/2 size-6 -translate-y-1/2 rounded-full ring-[3px] ring-background"
            style={{
              // L'arrivée est portée par une variable : les images-clés
              // interpolent `left` de zéro jusqu'à elle, et sans animation
              // l'élément reste posé au bon endroit.
              ["--arrivee" as string]: `calc(${(m.ms / span) * 100}% - 0.75rem)`,
              left: `calc(${(m.ms / span) * 100}% - 0.75rem)`,
              background: m.color,
              animationDelay: `${i * 220}ms`,
            }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm">
        {marks.map((m) => (
          <span key={m.who} className="flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ background: m.color }} />
            <span className="font-medium">{m.who}</span>
            <span className="font-black tabular-nums">{formatSeconds(m.ms)}</span>
          </span>
        ))}
      </div>
      <p className="duel-pop mt-1.5 text-center text-base font-black" style={{ animationDelay: "900ms" }}>
        {gap === 0 ? (
          <span className="text-muted-foreground">Le même temps au dixième — personne ne prend le point.</span>
        ) : (
          <>
            ⚡ {formatSeconds(gap)} d&apos;avance pour {premier}
            {vainqueur === premier && (
              <span className="ml-2 rounded-full px-2 py-0.5 text-sm" style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}>
                +1
              </span>
            )}
          </>
        )}
      </p>
    </div>
  );
}
