"use client";

/**
 * Taux de victoire cumulé au fil des parties — même esprit que duel-chart.tsx
 * (une ligne, pas des barres : la question est "est-ce que je progresse ?",
 * une question de tendance) mais à l'échelle de l'historique plutôt que
 * d'une seule partie question par question.
 */
export function HistoryTrend({
  results,
  className = "",
}: {
  /** Du plus ancien au plus récent — l'appelant inverse listDuelHistory/listDuelMatchHistory, qui renvoient l'inverse. */
  results: ("win" | "loss" | "draw")[];
  className?: string;
}) {
  const count = results.length;
  if (count === 0) return null;

  let wins = 0;
  const winRate = results.map((r, i) => {
    if (r === "win") wins++;
    return (wins / (i + 1)) * 100;
  });

  const W = 320;
  const H = 100;
  const PAD = { t: 10, r: 10, b: 18, l: 10 };
  const x = (i: number) => (count === 1 ? W / 2 : PAD.l + (i / (count - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number) => H - PAD.b - (v / 100) * (H - PAD.t - PAD.b);

  const path = winRate.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const finalRate = winRate[count - 1];
  const lineColor = finalRate >= 50 ? "var(--candy-win)" : "var(--candy-lose)";

  const dotColor = { win: "var(--candy-win)", loss: "var(--candy-lose)", draw: "var(--candy-gold)" } as const;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={`Taux de victoire actuel : ${Math.round(finalRate)} %`}>
        <line x1={PAD.l} x2={W - PAD.r} y1={y(50)} y2={y(50)} stroke="currentColor" strokeWidth={1} strokeDasharray="3 3" className="text-muted-foreground/25" />
        <path d={path} fill="none" stroke={lineColor} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {results.map((r, i) => (
          <circle key={i} cx={x(i)} cy={H - PAD.b + 8} r={i === count - 1 ? 4 : 3} fill={dotColor[r]} />
        ))}
        <text x={W - PAD.r} y={y(finalRate) - 6} textAnchor="end" fontSize={11} className="fill-foreground font-bold tabular-nums">
          {Math.round(finalRate)} %
        </text>
      </svg>
    </div>
  );
}
