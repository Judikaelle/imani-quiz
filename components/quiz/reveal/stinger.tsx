"use client";

import { useEffect, useState } from "react";
import type { DuelSound } from "@/components/quiz/duel-sounds";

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
}: {
  title: string;
  subtitle: string;
  tone: string;
  joker: boolean;
  playFx: (name: DuelSound, gain?: number) => void;
  onTear: () => void;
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
  const tear = () => {
    if (torn) return;
    setTorn(true);
    playFx("tear");
    window.setTimeout(onTear, 600);
  };

  const card = (
    <div
      className="candy-stinger relative grid place-items-center rounded-[2rem] border-4 border-foreground/15 px-10 py-8 shadow-[0_10px_0_var(--candy-shadow)]"
      style={{ ["--candy-tone" as string]: tone, background: `color-mix(in srgb, ${tone} 14%, var(--card))` }}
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
        aria-label={`${title} — cliquer pour décoller`}
        className={`duel-stinger candy-tear ${torn ? "is-torn" : ""}`}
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
