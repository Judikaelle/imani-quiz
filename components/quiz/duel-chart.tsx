"use client";

import { useId, useState } from "react";
import { echelleDuGraphe } from "@/lib/duel/echelle";
import { REGLAGE_ACTIF, type ReglageApparence } from "@/lib/reveal/reglage";

/**
 * Score cumulé des deux joueurs, question par question.
 *
 * Une courbe et non des barres : la question posée est « quand la partie
 * a-t-elle basculé ? », qui est une question de forme et non de quantité —
 * seule une ligne montre un croisement. Des barres donneraient le total sans
 * jamais montrer le renversement.
 *
 * Les deux teintes joueur séparent correctement en vision daltonienne
 * (ΔE 9,3 en deutéranopie) mais restent sous 3:1 de contraste avec le fond,
 * ce qui interdit de leur confier seules l'identité : chaque série porte donc
 * son nom directement à son extrémité.
 *
 * Trois choses le distinguent de sa première version, et toutes trois
 * viennent du même reproche — il ressemblait à un graphique de tableur posé
 * au milieu d'un jeu :
 *
 * - **le croisement est nommé.** C'est le seul événement que ce graphe existe
 *   pour montrer, et ce n'était qu'un trait pointillé anonyme ;
 * - **l'échelle colle au score** (voir lib/duel/echelle.ts) au lieu de monter
 *   au palier suivant, ce qui tassait les deux courbes dans le tiers bas ;
 * - **un dégradé sous chaque courbe**, qui donne au bloc la matière des
 *   autres cartes du projecteur plutôt qu'un fond plat.
 */

/** La question la plus proche d'une abscisse, bornée à ce qui est tracé. */
export function questionSurvolee(fraction: number, count: number, limit: number): number {
  return Math.max(1, Math.min(limit, Math.round(fraction * count)));
}

export function DuelChart({
  mine,
  theirs,
  me,
  them,
  upTo,
  className = "",
  apparence = REGLAGE_ACTIF.apparence,
}: {
  /** Points gagnés à chaque question, dans l'ordre. */
  mine: number[];
  theirs: number[];
  me: string;
  them: string;
  /** Ne tracer que jusqu'à cette question incluse — le graphe se dessine au fil du reveal. */
  upTo?: number;
  className?: string;
  /** Les teintes des deux joueurs, du profil en cours — voir TimeDuel. */
  apparence?: ReglageApparence;
}) {
  const count = Math.min(mine.length, theirs.length);
  const limit = Math.max(0, Math.min(upTo ?? count, count));
  // Les identifiants des dégradés sont uniques par instance : deux graphes sur
  // la même page — le Banc en pose un à côté du jeu — se voleraient sinon
  // leurs fonds, le second écrasant les définitions du premier.
  const cle = useId().replace(/:/g, "");

  /** La question désignée à la souris ou au doigt, s'il y en a une. */
  const [vise, setVise] = useState<number | null>(null);

  const cumulative = (points: number[]) => {
    const out = [0];
    for (let i = 0; i < count; i++) out.push(out[i] + points[i]);
    return out;
  };
  const cumMine = cumulative(mine);
  const cumTheirs = cumulative(theirs);
  const { maxY, pas } = echelleDuGraphe(Math.max(cumMine[count], cumTheirs[count]));

  const W = 340;
  const H = 168;
  const PAD = { t: 18, r: 62, b: 26, l: 30 };
  const x = (i: number) => PAD.l + (i / count) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / maxY) * (H - PAD.t - PAD.b);

  const path = (values: number[]) =>
    values
      .slice(0, limit + 1)
      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");
  /** La même ligne, refermée sur l'axe : c'est elle qui porte le dégradé. */
  const aire = (values: number[]) =>
    limit < 1 ? "" : `${path(values)} L${x(limit).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;

  const series = [
    { name: me, cum: cumMine, color: apparence.couleurMien, fond: `mien-${cle}` },
    { name: them, cum: cumTheirs, color: apparence.couleurSien, fond: `sien-${cle}` },
  ];

  // Première question où la tête change — le seul événement que ce graphe
  // existe pour montrer.
  let crossing: number | null = null;
  for (let i = 1; i <= limit; i++) {
    const before = Math.sign(cumMine[i - 1] - cumTheirs[i - 1]);
    const after = Math.sign(cumMine[i] - cumTheirs[i]);
    if (before !== 0 && after !== 0 && before !== after) crossing = i;
  }
  const passeDevant = crossing === null ? null : cumMine[crossing] > cumTheirs[crossing] ? me : them;

  const surLeGraphe = (e: React.PointerEvent<SVGSVGElement>) => {
    const boite = e.currentTarget.getBoundingClientRect();
    if (boite.width === 0) return;
    // De la largeur rendue vers le repère du viewBox, puis vers un rang de
    // question : le SVG se met à l'échelle, pas les coordonnées.
    const dansLeViewBox = ((e.clientX - boite.left) / boite.width) * W;
    setVise(questionSurvolee((dansLeViewBox - PAD.l) / (W - PAD.l - PAD.r), count, limit));
  };

  // Colonne flex : le SVG suivait sa seule largeur (viewBox + w-full), donc
  // sa hauteur tombait du ratio et débordait du cadre qu'on lui donnait.
  // En flex-1/min-h-0 il se cale sur la hauteur disponible et se contente de
  // se centrer dedans.
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="mb-1 flex shrink-0 items-baseline justify-between gap-3">
        <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">
          Comment la partie a tourné
        </p>
        <div className="flex items-center gap-3 text-xs font-black">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <i className="size-2.5 rounded-full" style={{ background: s.color }} />
              {s.name} <span className="tabular-nums">{s.cum[limit]}</span>
            </span>
          ))}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="min-h-0 w-full flex-1 overflow-visible"
        role="img"
        aria-label={`Score cumulé : ${me} ${cumMine[limit]}, ${them} ${cumTheirs[limit]} après ${limit} question${limit > 1 ? "s" : ""}.`}
        onPointerMove={surLeGraphe}
        onPointerDown={surLeGraphe}
        onPointerLeave={() => setVise(null)}
      >
        <defs>
          {series.map((s) => (
            <linearGradient key={s.fond} id={s.fond} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>

        {Array.from({ length: Math.round(maxY / pas) + 1 }, (_, k) => k * pas).map((v) => (
          <g key={v}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              stroke="currentColor"
              strokeWidth={1}
              className="text-muted-foreground/20"
            />
            <text x={PAD.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize={8} className="fill-muted-foreground tabular-nums">
              {v}
            </text>
          </g>
        ))}

        {crossing !== null && (
          <g>
            <rect
              x={x(crossing - 0.5) - 4}
              y={PAD.t}
              width={8}
              height={H - PAD.b - PAD.t}
              rx={4}
              fill="var(--candy-gold)"
              fillOpacity={0.1}
            />
            <line
              x1={x(crossing - 0.5)}
              x2={x(crossing - 0.5)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="var(--candy-gold)"
              strokeOpacity={0.5}
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
            {/* Nommé, et pas seulement marqué : « il s'est passé quelque chose
                ici » ne vaut que si l'on dit quoi. */}
            <g transform={`translate(${x(crossing - 0.5)}, ${PAD.t - 8})`}>
              <rect x={-46} y={-8} width={92} height={16} rx={8} fill="var(--candy-gold)" />
              <text x={0} y={4} textAnchor="middle" fontSize={8} fontWeight={900} fill="var(--candy-ink)">
                {passeDevant} passe devant
              </text>
            </g>
          </g>
        )}

        {series.map((s) => (
          <path key={`aire-${s.name}`} d={aire(s.cum)} fill={`url(#${s.fond})`} />
        ))}

        {series.map((s) => (
          <g key={s.name}>
            <path
              d={path(s.cum)}
              fill="none"
              stroke={s.color}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeLinecap="round"
              className="duel-trace"
            />
            {s.cum.slice(0, limit + 1).map((v, i) => (
              // Anneau à la couleur du fond : deux marqueurs superposés
              // restent lisibles l'un sur l'autre.
              <circle
                key={`${s.name}-${i}`}
                cx={x(i)}
                cy={y(v)}
                r={i === limit ? 4.5 : i === vise ? 5 : 3}
                fill={s.color}
                stroke="var(--background)"
                strokeWidth={2}
              />
            ))}
            <g transform={`translate(${x(limit) + 8}, ${y(s.cum[limit])})`}>
              <rect x={0} y={-8} width={Math.min(52, 16 + s.name.length * 5)} height={16} rx={8} fill={s.color} />
              <text
                x={Math.min(52, 16 + s.name.length * 5) / 2}
                y={4}
                textAnchor="middle"
                fontSize={8}
                fontWeight={900}
                fill="var(--candy-ink)"
              >
                {s.name}
              </text>
            </g>
          </g>
        ))}

        {vise !== null && (
          <g>
            <line
              x1={x(vise)}
              x2={x(vise)}
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="var(--candy-gold)"
              strokeOpacity={0.55}
              strokeWidth={1.5}
            />
            {/* Le panneau bascule du côté où il y a la place : à droite des
                dernières questions, il sortirait du cadre. */}
            <g transform={`translate(${vise > count / 2 ? x(vise) - 96 : x(vise) + 10}, ${PAD.t + 2})`}>
              <rect
                x={0}
                y={0}
                width={86}
                height={46}
                rx={9}
                fill="var(--card)"
                stroke="currentColor"
                className="text-foreground/20"
                strokeWidth={1.5}
              />
              <text x={8} y={14} fontSize={8} fontWeight={900} className="fill-foreground">
                Question {vise}
              </text>
              {series.map((s, rang) => (
                <g key={`vise-${s.name}`} transform={`translate(0, ${24 + rang * 13})`}>
                  <circle cx={12} cy={-3} r={3} fill={s.color} />
                  <text x={20} y={0} fontSize={8} className="fill-muted-foreground">
                    {s.name}
                  </text>
                  <text x={78} y={0} textAnchor="end" fontSize={8} fontWeight={900} className="fill-foreground tabular-nums">
                    {s.cum[vise]}
                  </text>
                </g>
              ))}
            </g>
          </g>
        )}

        {Array.from({ length: count }, (_, i) => i + 1)
          .filter((q) => q === 1 || q % 3 === 0 || q === count)
          .map((q) => (
            <text key={q} x={x(q)} y={H - PAD.b + 12} textAnchor="middle" fontSize={8} className="fill-muted-foreground">
              Q{q}
            </text>
          ))}
      </svg>
    </div>
  );
}
