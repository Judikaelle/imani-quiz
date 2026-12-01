"use client";

import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { Autocollant, Figure } from "@/components/multi/reveal-pieces";
import { playerName } from "@/lib/duel/display";
import { APRES_LA_LIGNE_MS, auCentieme, avanceeDe, type Bataille, horlogeDe, verdictDe } from "@/lib/multi/bataille-au-temps";
import type { Vedette } from "@/lib/multi/reveal";

/**
 * La bataille au temps, à la place des tuiles le temps qu'elle se court : un
 * couloir par bonne réponse, l'horloge, et l'Éclair collé sur le couloir de
 * qui passe la ligne le premier. Le calcul est dans
 * lib/multi/bataille-au-temps.ts, où il est testé ; ici, on le lit à
 * l'instant `t`, en millisecondes depuis le début de la bataille.
 */
export function SceneBataille({
  bataille,
  t,
  questionId,
  eclair,
  username,
  partis,
  avatarDe,
  compacte = false,
}: {
  bataille: Bataille;
  t: number;
  questionId: string;
  /** L'autocollant de l'Éclair, retiré des vedettes pour se coller ici (`eclairHorsDesVedettes`). */
  eclair: Vedette | null;
  username: string;
  partis: string[];
  avatarDe: (u: string) => string | null;
  /** Au face-à-face, dans la colonne des propositions, entre les deux panneaux. */
  compacte?: boolean;
}) {
  const m = useT().multi.bataille;
  const langue = useLangue();
  const b = bataille;
  const horloge = horlogeDe(b, t);
  const lent = b.ralenti !== null && t >= b.ralenti.de && t < b.ralenti.a;
  const jouee = t >= b.decision + APRES_LA_LIGNE_MS;

  return (
    <section
      aria-label={m.titre}
      data-bataille=""
      className={`duel-rise candy-card flex flex-col gap-4 pb-5 pt-5 transition-shadow ${compacte ? "px-4" : "px-6"}`}
      style={{ boxShadow: lent ? "0 0 0 4px var(--candy-gold), 0 0 34px color-mix(in srgb, var(--candy-gold) 45%, transparent)" : undefined }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={`leading-none ${compacte ? "text-xl" : "text-3xl"}`} style={{ fontFamily: "var(--font-display)" }}>
            {m.titre}
          </p>
          <p className="mt-1.5 text-sm font-bold text-muted-foreground">{compacte ? m.regleCourte : m.regle}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span data-horloge="" className={`font-mono font-black tabular-nums ${compacte ? "text-xl" : "text-3xl"}`} style={{ color: "var(--candy-gold)" }}>
            {auCentieme(horloge, langue)}
          </span>
          {/* Sa place est tenue hors du ralenti : la pulsation, qui anime
              l'opacité, le rallumerait. */}
          <span className={lent ? undefined : "invisible"} data-photo-finish={lent ? "" : undefined}>
            <span
              className="duel-pulse rounded-full px-3 py-0.5 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.14em]"
              style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}
            >
              {m.photoFinish}
            </span>
          </span>
        </div>
      </div>

      <ol className="flex flex-col gap-1.5" aria-label={m.couloirs}>
        {b.couloirs.map((u) => {
          const arrive = t >= b.arrivees[u];
          const gagne = arrive && jouee && b.eclair === u;
          const p = avanceeDe(b, u, t);
          return (
            <li
              key={u}
              data-couloir={u}
              data-arrive={arrive ? "" : undefined}
              className={`relative grid h-12 items-center ${compacte ? "grid-cols-[minmax(0,4rem)_minmax(0,1fr)_5rem] gap-2" : "grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)_5.5rem] gap-3"}`}
              style={{ opacity: partis.includes(u) ? 0.55 : undefined }}
            >
              <span className="truncate text-sm font-black" style={{ color: u === username ? "var(--candy-gold)" : undefined }}>
                {playerName(u)}
              </span>
              <span className="relative h-full">
                <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-foreground/10" />
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-1/2 h-9 w-1 -translate-y-1/2 rounded-sm"
                  style={{ background: "repeating-linear-gradient(180deg, var(--foreground) 0 5px, transparent 5px 10px)" }}
                />
                <span
                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    left: `calc(1.1rem + ${p} * (100% - 2.2rem))`,
                    boxShadow: u === username ? "0 0 0 3px var(--candy-gold)" : undefined,
                  }}
                >
                  <Figure avatar={avatarDe(u)} joueur={u} taille="size-9 text-lg" />
                </span>
              </span>
              <span
                data-temps={arrive ? b.temps[u] : undefined}
                className="whitespace-nowrap text-right font-mono text-sm font-black tabular-nums transition-opacity"
                style={{ opacity: arrive ? 1 : 0, color: gagne ? "var(--candy-gold)" : undefined }}
              >
                {auCentieme(b.temps[u], langue)}
                {gagne ? " ⚡" : ""}
              </span>
              {/* L'Éclair se pose au milieu du couloir, sans lui prendre de
                  place ni cacher la figure ou le temps, au bout. */}
              {gagne && eclair?.username === u && (
                <span className={`pointer-events-none absolute top-1/2 z-10 h-0 w-0 ${compacte ? "left-[40%]" : "left-1/2"}`}>
                  <Autocollant id={`${questionId}:bataille:${eclair.sticker.titre}`} a={eclair.sticker} penche="-5deg" echelle={compacte ? 0.5 : 0.55} />
                </span>
              )}
            </li>
          );
        })}
      </ol>

      <p data-bataille-verdict="" className="min-h-5 text-sm font-black" aria-live="polite">
        {jouee ? verdictDe(b, username, m.verdict, langue) : ""}
      </p>
    </section>
  );
}
