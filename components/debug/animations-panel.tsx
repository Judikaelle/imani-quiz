"use client";

import { useState } from "react";

/**
 * Les animations du jeu, rejouables une à une.
 *
 * Sur son propre onglet : elles n'ont rien à voir avec le projecteur, dont
 * elles partageaient l'écran, et un outil de mise au point qui empile trois
 * sujets sans rapport fait perdre le temps qu'il prétend gagner.
 *
 * Le remontage est la relance — passer par `null` le temps d'un rendu, sans
 * quoi reposer la même classe ne rejoue rien.
 */
const ANIMATIONS = [
  "duel-boing",
  "duel-drop",
  "duel-rise",
  "duel-pop",
  "duel-slam",
  "duel-shake",
  "duel-wobble",
  "duel-flash",
  "duel-from-left",
  "duel-from-right",
  "duel-gain",
  "duel-curtain",
] as const;

export function AnimationsPanel() {
  const [anim, setAnim] = useState<string | null>(null);
  const bouton = "candy-btn px-4 py-2 text-sm";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
      <section>
        <h2 className="mb-3 text-xl font-black">Animations</h2>
        <div className="flex flex-wrap gap-2">
          {ANIMATIONS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setAnim(null);
                // Le temps d'un rendu sans l'élément : sans ce passage par
                // null, remonter la même classe ne relance rien.
                requestAnimationFrame(() => setAnim(a));
              }}
              className={bouton}
              style={anim === a ? actif : inactif}
            >
              {a}
            </button>
          ))}
        </div>
        <div className="mt-4 grid min-h-24 place-items-center rounded-2xl border-[3px] border-border">
          {anim && (
            <span key={anim} className={`${anim} candy-btn px-8 py-4 text-lg`} style={{ background: "var(--card)" }}>
              {anim}
            </span>
          )}
        </div>
      </section>
  );
}
