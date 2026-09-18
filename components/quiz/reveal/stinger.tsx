"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";
import { type PlacementBloc, stylePlacement } from "@/lib/reveal/reglage";

/**
 * The title card: rays turning slowly behind, a word extruded by a stack of
 * solid shadows, a ribbon slightly off-square. The joker rides along only on
 * the reversals — a claim that turned on the person who made it.
 */
export function Stinger({
  title,
  subtitle,
  tone,
  joker,
  playFx,
  onTear,
  autoTearMs,
  decollable = true,
  placement,
  depuisMs,
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  playFx: (name: DuelSound, gain?: number) => void;
  onTear: () => void;
  /** Décolle la carte tout seul après ce délai. Le reveal l'omet — là, c'est le joueur qui donne le rythme. */
  autoTearMs?: number;
  /**
   * La carte se laisse-t-elle décoller ?
   *
   * Non au banc d'essai, où l'horloge est imposée : là, c'est la frise qui
   * décide de ce qui est à l'écran, et un clic sert à ouvrir les réglages du
   * bloc. Décoller y faisait disparaître pour toujours ce qu'on venait
   * justement de désigner.
   */
  decollable?: boolean;
  /** Où le profil pose la carte. Absent — le menu, les parcours — elle reste centrée. */
  placement?: PlacementBloc;
  /**
   * Depuis combien de temps la carte est posée, dans le temps du SCÉNARIO.
   *
   * Absent en partie : l'animation court alors sur l'horloge du navigateur,
   * ce qui est exactement ce qu'il faut — elle raconte toute la vie de la
   * carte, apparition, pause, effacement, et finit à opacité zéro.
   *
   * Au Banc, cette horloge-là est la mauvaise. On s'y arrête justement pour
   * regarder, et la carte s'effaçait deux secondes et demie plus tard, frise
   * immobile : on réglait un sticker qui n'était plus là. Donné, ce temps
   * POSITIONNE l'animation au lieu de la déclencher — même principe que la
   * course des temps et le décompte, et même conséquence : une graduation
   * donne toujours la même image.
   */
  depuisMs?: number;
}) {
  const [torn, setTorn] = useState(false);

  // Mounted only while the card is up, and keyed by title upstream — so
  // mounting is the cue, and it can't fire twice for the same card.
  useEffect(() => {
    playFx("stinger");
  }, [playFx]);

  // Le retrait attend la fin de la déchirure : l'enlever du DOM au clic
  // ferait disparaître l'animation avant qu'on la voie. Le son, lui, part
  // aussitôt — c'est le geste qu'il accompagne, pas sa conséquence.
  const tear = useCallback(() => {
    if (torn || !decollable) return;
    setTorn(true);
    playFx("tear");
    window.setTimeout(onTear, 600);
  }, [torn, decollable, playFx, onTear]);

  // Un sticker qui sert de transition ne doit pas attendre un clic : il se
  // décolle seul, et cliquer avant ne fait que l'accélérer.
  //
  // Le minuteur est armé une fois pour toutes, et appelle `tear` à travers
  // une référence. Le faire dépendre de `tear` semblait plus honnête et ne
  // marchait pas : `onTear` arrive de la salle de match sous forme de flèche
  // recréée à chaque rendu, or celle-ci sonde le serveur chaque seconde. Le
  // minuteur était donc désarmé et réarmé toutes les secondes sans jamais
  // atteindre son terme, et la carte restait à l'écran — le joueur se
  // croyait bloqué au début de la manche suivante.
  const tearRef = useRef(tear);
  useEffect(() => {
    tearRef.current = tear;
  }, [tear]);
  useEffect(() => {
    if (!autoTearMs) return;
    const id = window.setTimeout(() => tearRef.current(), autoTearMs);
    return () => window.clearTimeout(id);
  }, [autoTearMs]);

  const card = (
    <div
      className="candy-stinger relative grid place-items-center rounded-[2rem] border-4 border-foreground/15 px-10 py-8 shadow-[0_10px_0_var(--candy-shadow)]"
      style={{
        ["--candy-tone" as string]: tone,
        background: `color-mix(in srgb, ${tone} 14%, var(--card))`,
        ...(placement ? stylePlacement(placement) : {}),
      }}
    >
      <div className="candy-rays" />
      <p className="candy-word text-center text-5xl sm:text-7xl">{title}</p>
      <p className="candy-ribbon mt-4 px-4 py-1.5 text-center text-base font-bold">{subtitle}</p>
      {joker && (
        <span className="candy-joker absolute -bottom-7 -right-5 text-7xl leading-none" aria-hidden="true">
          🃏
        </span>
      )}
    </div>
  );

  return (
    <div className="fixed inset-x-0 top-[18%] z-30 flex justify-center px-6">
      <button
        type="button"
        onClick={tear}
        // Le repère est ICI, et non sur la carte : la carte est rendue trois
        // fois — la visible, plus les deux moitiés en dents de scie — donc le
        // repère y paraissait en trois exemplaires. Le Banc dessinait trois
        // contours superposés, et un parcours qui visait le sticker tombait
        // sur un choix de trois éléments, ce qui l'a déjà rendu vert sur du
        // code faux.
        data-bloc="stickers"
        aria-label={`${title} — cliquer pour décoller`}
        className={`duel-stinger candy-tear ${torn ? "is-torn" : ""}`}
        // Un délai négatif place l'animation à l'instant voulu ; la mettre en
        // pause l'y laisse. C'est ce couple qui transforme une animation qui
        // court en une image qu'on choisit.
        style={depuisMs === undefined ? undefined : { animationDelay: `-${Math.max(0, depuisMs)}ms`, animationPlayState: "paused" }}
      >
        {/* La carte est rendue trois fois : une pour la place qu'elle occupe,
            deux copies découpées en dents de scie qui se séparent au clic. */}
        <span className={torn ? "invisible" : "block"}>{card}</span>
        <span className="candy-tear__half candy-tear__half--left" aria-hidden="true">
          {card}
        </span>
        <span className="candy-tear__half candy-tear__half--right" aria-hidden="true">
          {card}
        </span>
      </button>
    </div>
  );
}
