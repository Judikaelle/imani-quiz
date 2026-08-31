"use client";

import { formatSeconds } from "@/components/quiz/reveal/format";
import { allureDe } from "@/lib/duel/allure";

/**
 * La course des temps de réponse.
 *
 * C'était une frise : deux points posés sur un axe, et l'affaire était pliée
 * avant qu'on ait regardé. C'est maintenant une course en deux couloirs. Les
 * deux coureurs partent ensemble et avancent sur l'axe du temps ; chacun
 * s'arrête à l'instant où son joueur a répondu, si bien que le premier arrêté
 * est le plus rapide. Rien n'est truqué : la position d'arrivée reste le vrai
 * temps de réponse, seule la façon d'y aller est mise en scène.
 *
 * Et elle l'est franchement — voir lib/duel/allure.ts. À vitesse égale le meneur ne
 * changerait jamais, et une course dont on connaît l'issue au premier
 * cinquième n'est pas une course.
 *
 * Le projecteur s'arrête ici quand les deux ont juste, parce que c'est le seul
 * cas où le chrono décide de quelque chose : le point de vitesse.
 */

/** Combien de temps dure la course, pour le plus lent des deux. */
const COURSE_MS = 4200;
/** Le plus rapide met moins longtemps — mais jamais si peu qu'on rate son départ. */
const COURSE_MIN_MS = 1100;

export function TimeDuel({
  myMs,
  theirMs,
  limitMs,
  me,
  them,
  vainqueur,
  graine = "",
}: {
  myMs: number;
  theirMs: number;
  limitMs: number;
  me: string;
  them: string;
  /** Qui empoche le point de vitesse ; personne à égalité de temps. */
  vainqueur?: string | null;
  /** De quoi tirer les allures — l'identifiant de la question suffit. */
  graine?: string;
}) {
  const span = Math.max(limitMs, myMs, theirMs, 1);
  const gap = Math.abs(myMs - theirMs);
  const premier = myMs <= theirMs ? me : them;
  const lent = Math.max(myMs, theirMs, 1);

  const couloirs = [
    { who: me, ms: myMs, color: "var(--candy-p1)", graine: `${graine}|a` },
    { who: them, ms: theirMs, color: "var(--candy-p2)", graine: `${graine}|b` },
  ];

  return (
    <div className="duel-drop candy-card px-7 py-2.5">
      <p className="mb-1 text-center text-[0.7rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
        Qui a répondu le premier
      </p>

      <div className="flex flex-col gap-2">
        {couloirs.map((c) => {
          // Le plus lent occupe toute la course ; l'autre s'arrête d'autant
          // plus tôt qu'il a répondu vite. C'est là qu'est le suspense : on
          // regarde qui va s'immobiliser en premier.
          const duree = Math.max(COURSE_MIN_MS, Math.round((COURSE_MS * c.ms) / lent));
          const arrivee = `${(c.ms / span) * 100}%`;
          const style = {
            ["--arrivee" as string]: arrivee,
            ["--duel-lane" as string]: c.color,
            animationDuration: `${duree}ms`,
          } as React.CSSProperties;
          return (
            // pt-5 : la place du nom, qui voyage au-dessus du point.
            <div key={c.who} className="pt-5">
              <div className="duel-couloir h-3.5">
                <div className={`duel-remplissage duel-allure-${allureDe(c.graine)}`} style={style} />
                <div className={`duel-coureur duel-allure-${allureDe(c.graine)}`} style={style}>
                  {/* Au-dessus du point et non sous la barre : à deux couloirs,
                      une légende en pied ne dit plus lequel est lequel. */}
                  <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-black">
                    {c.who}
                  </span>
                  <span
                    className="absolute -top-2 -left-2 block size-4 rounded-full ring-[3px] ring-background"
                    style={{ background: c.color }}
                  />
                  {/* Le temps n'apparaît qu'à l'arrivée : l'afficher au départ
                      dirait où le point va s'arrêter, et il n'y aurait plus
                      rien à attendre. */}
                  <span
                    className="duel-pop absolute -top-2 left-3.5 whitespace-nowrap text-xs font-black tabular-nums"
                    style={{ color: c.color, animationDelay: `${duree}ms` }}
                  >
                    {formatSeconds(c.ms)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p
        className="duel-pop mt-1.5 text-center text-base font-black"
        style={{ animationDelay: `${COURSE_MS + 200}ms` }}
      >
        {gap === 0 ? (
          <span className="text-muted-foreground">Le même temps au dixième — personne ne prend le point.</span>
        ) : (
          <>
            ⚡ {formatSeconds(gap)} d&apos;avance pour {premier}
            {vainqueur === premier && (
              <span
                className="ml-2 rounded-full px-2 py-0.5 text-sm"
                style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}
              >
                +1
              </span>
            )}
          </>
        )}
      </p>
    </div>
  );
}
