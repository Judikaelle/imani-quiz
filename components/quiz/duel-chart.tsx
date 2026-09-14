"use client";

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
 */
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

  const cumulative = (points: number[]) => {
    const out = [0];
    for (let i = 0; i < count; i++) out.push(out[i] + points[i]);
    return out;
  };
  const cumMine = cumulative(mine);
  const cumTheirs = cumulative(theirs);
  const top = Math.max(cumMine[count], cumTheirs[count], 10);
  // Arrondi au palier supérieur pour que la grille tombe juste.
  const step = top <= 60 ? 20 : top <= 150 ? 50 : 100;
  const maxY = Math.ceil(top / step) * step;

  const W = 340;
  const H = 168;
  const PAD = { t: 12, r: 60, b: 24, l: 28 };
  const x = (i: number) => PAD.l + (i / count) * (W - PAD.l - PAD.r);
  const y = (v: number) => H - PAD.b - (v / maxY) * (H - PAD.t - PAD.b);

  const path = (values: number[]) =>
    values
      .slice(0, limit + 1)
      .map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`)
      .join(" ");

  const series = [
    { name: me, cum: cumMine, color: apparence.couleurMien },
    { name: them, cum: cumTheirs, color: apparence.couleurSien },
  ];

  // Première question où la tête change — le seul événement que ce graphe
  // existe pour montrer.
  let crossing: number | null = null;
  for (let i = 1; i <= limit; i++) {
    const before = Math.sign(cumMine[i - 1] - cumTheirs[i - 1]);
    const after = Math.sign(cumMine[i] - cumTheirs[i]);
    if (before !== 0 && after !== 0 && before !== after) crossing = i;
  }

  // Colonne flex : le SVG suivait sa seule largeur (viewBox + w-full), donc
  // sa hauteur tombait du ratio et débordait du cadre qu'on lui donnait.
  // En flex-1/min-h-0 il se cale sur la hauteur disponible et se contente de
  // se centrer dedans.
  return (
    <div className={`flex flex-col ${className}`}>
      <div className="mb-1 flex shrink-0 justify-center gap-4 text-xs font-bold">
        <span className="flex items-center gap-1.5">
          <i className="size-3 rounded-full" style={{ background: apparence.couleurMien }} />
          {me}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-3 rounded-full" style={{ background: apparence.couleurSien }} />
          {them}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="min-h-0 w-full flex-1 overflow-visible"
        role="img"
        aria-label={`Score cumulé : ${me} ${cumMine[limit]}, ${them} ${cumTheirs[limit]} après ${limit} question${limit > 1 ? "s" : ""}.`}
      >
        {Array.from({ length: maxY / step + 1 }, (_, k) => k * step).map((v) => (
          <g key={v}>
            <line
              x1={PAD.l}
              x2={W - PAD.r}
              y1={y(v)}
              y2={y(v)}
              stroke="currentColor"
              strokeWidth={1}
              className="text-muted-foreground/25"
            />
            <text x={PAD.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize={8} className="fill-muted-foreground tabular-nums">
              {v}
            </text>
          </g>
        ))}

        {crossing !== null && (
          <line
            x1={x(crossing - 0.5)}
            x2={x(crossing - 0.5)}
            y1={PAD.t}
            y2={H - PAD.b}
            stroke="var(--candy-gold)"
            strokeWidth={2}
            strokeDasharray="3 3"
          />
        )}

        {series.map((s) => (
          <g key={s.name}>
            <path d={path(s.cum)} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
            {s.cum.slice(0, limit + 1).map((v, i) => (
              // Anneau à la couleur du fond : deux marqueurs superposés
              // restent lisibles l'un sur l'autre.
              <circle
                key={`${s.name}-${i}`}
                cx={x(i)}
                cy={y(v)}
                r={i === limit ? 5 : 3}
                fill={s.color}
                stroke="var(--background)"
                strokeWidth={2}
              />
            ))}
            <text x={x(limit) + 10} y={y(s.cum[limit]) + 4} fontSize={11} className="fill-foreground font-bold tabular-nums">
              {s.name} {s.cum[limit]}
            </text>
          </g>
        ))}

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
