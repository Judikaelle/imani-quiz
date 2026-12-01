"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { useEffect, useRef } from "react";
import { Figure } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import { LA_SUITE_MS, MONTEE_DE_LA_PREMIERE_MS, type Podium, VICTOIRE_MS } from "@/lib/multi/podium";

/** Or, argent, bronze : la couleur de chaque marche, selon sa hauteur. */
const TEINTES = { 1: "var(--candy-gold)", 2: "#d5d0e6", 3: "#d9a066" } as const;
const HAUTEURS = { 1: "h-44", 2: "h-32", 3: "h-24" } as const;

/**
 * Le podium de la finale, à la place des tuiles et du classement, une fois la
 * dernière course courue. Le calcul est dans lib/multi/podium.ts, où il est
 * testé ; ici, on le lit à l'instant `t`, en millisecondes depuis le début
 * du podium.
 */
export function PodiumDeLaFinale({
  podium,
  t,
  phrase,
  username,
  partis,
  avatarDe,
}: {
  podium: Podium;
  t: number;
  /** Ce que le podium me dit, une fois la première marche montée (`phraseDuPodium`). */
  phrase: string;
  username: string;
  partis: string[];
  avatarDe: (u: string) => string | null;
}) {
  // Les confettis, une fois, quand la première marche monte — et pas pour une
  // page rechargée longtemps après.
  const pd = useT().multi.podium;
  const tire = useRef(false);
  const premiere = t >= MONTEE_DE_LA_PREMIERE_MS;
  useEffect(() => {
    if (!premiere || tire.current) return;
    tire.current = true;
    if (t > MONTEE_DE_LA_PREMIERE_MS + 1_200) return;
    import("canvas-confetti").then(({ default: confetti }) =>
      confetti({
        particleCount: 140,
        spread: 90,
        origin: { x: 0.5, y: 0.45 },
        colors: ["#ffc63d", "#ff5fa8", "#1fb8de", "#2ecc7e", "#a46bff"],
        scalar: 1.2,
        disableForReducedMotion: true,
      }),
    );
  }, [premiere, t]);

  return (
    <div className="flex flex-col gap-4">
    <section
      aria-label={pd.titre}
      data-podium=""
      className="duel-rise candy-card relative flex flex-col items-center overflow-hidden px-6 pt-8"
      style={{ background: "radial-gradient(90% 80% at 50% 30%, color-mix(in srgb, var(--candy-magic) 30%, var(--card)) 0%, var(--card) 75%)" }}
    >
      <p className="text-center text-5xl leading-none" style={{ fontFamily: "var(--font-display)" }}>
        {pd.titre}
      </p>
      <ol
        aria-label={pd.suivantes}
        className="mt-4 flex min-h-7 flex-wrap justify-center gap-2 transition-opacity duration-300"
        style={{ opacity: t >= LA_SUITE_MS ? 1 : 0 }}
      >
        {podium.suite.map((l) => (
          <li
            key={l.username}
            className="flex items-center gap-1.5 rounded-full bg-foreground/10 px-3 py-1 text-sm font-bold"
            style={{
              boxShadow: l.username === username ? "0 0 0 2px var(--candy-gold)" : undefined,
              opacity: partis.includes(l.username) ? 0.55 : undefined,
            }}
          >
            <span className="font-mono text-xs text-muted-foreground">{pd.rang(l.rang)}</span>
            {playerName(l.username)}
            <span className="font-mono text-xs font-black">{l.points}</span>
          </li>
        ))}
      </ol>

      <ol className="mt-10 flex w-full items-end justify-center gap-3 sm:gap-5" aria-label={pd.podium}>
        {podium.marches.map((m) => {
          const montee = t >= m.monte;
          const victoire = podium.vainqueurs.includes(m.username) && t >= VICTOIRE_MS;
          return (
            <li
              key={m.username}
              data-marche={m.username}
              data-rang={m.rang}
              data-montee={montee ? "" : undefined}
              className="flex w-44 min-w-0 flex-col items-center gap-2 transition-[opacity,transform] duration-500 ease-out"
              style={{
                opacity: montee ? (partis.includes(m.username) ? 0.55 : 1) : 0,
                transform: montee ? undefined : "translateY(60px)",
              }}
            >
              <span className="flex h-9 items-end">
                {victoire && (
                  <span
                    data-victoire=""
                    className="multi-gommette whitespace-nowrap rounded-full px-4 py-1 text-sm font-black uppercase tracking-[0.14em]"
                    style={{ background: "var(--candy-gold)", color: "var(--candy-ink)", transform: "rotate(-4deg)" }}
                  >
                    {pd.victoire}
                  </span>
                )}
              </span>
              <span className="rounded-full" style={m.username === username ? { boxShadow: "0 0 0 4px var(--candy-gold), 0 0 22px var(--candy-gold)" } : undefined}>
                <Figure avatar={avatarDe(m.username)} joueur={m.username} taille="size-20 text-4xl" />
              </span>
              <span className="max-w-full truncate text-lg font-black">{playerName(m.username)}</span>
              <span
                className={`flex w-full ${HAUTEURS[m.hauteur]} flex-col items-center justify-center rounded-t-2xl`}
                style={{ background: TEINTES[m.hauteur], color: "var(--candy-ink)" }}
              >
                <span className="text-5xl leading-none" style={{ fontFamily: "var(--font-display)" }}>
                  {m.rang}
                </span>
                <span className="font-mono text-sm font-black">{pd.pts(m.points)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
    <p
      data-podium-phrase=""
      className="min-h-7 text-center text-lg font-black transition-opacity duration-300"
      style={{ opacity: premiere ? 1 : 0, color: podium.vainqueurs.includes(username) ? "var(--candy-gold)" : undefined }}
      aria-live="polite"
    >
      {premiere ? phrase : ""}
    </p>
    </div>
  );
}
