"use client";

import { useState } from "react";
import { questionPoints } from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * Le barème, manipulable.
 *
 * Ce qu'une bonne réponse rapporte tient à trois choses qui se composent —
 * la vitesse, la série, la certitude annoncée — et leur produit ne se devine
 * pas de tête. Régler la sensation d'un quiz demande de voir ce que vaut une
 * réponse rapide mais prudente contre une réponse lente et assumée.
 *
 * C'est la vraie fonction du jeu qui calcule, pas une copie : un barème
 * recopié ici dériverait du sien sans qu'on le voie.
 */
/** Un curseur nommé, valeur en regard : hors du composant, sinon il se remonte à chaque frappe. */
function Reglage({
  quoi,
  valeur,
  unite,
  min,
  max,
  poser,
}: {
  quoi: string;
  valeur: number;
  unite: string;
  min: number;
  max: number;
  poser: (n: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between text-xs text-muted-foreground">
        {quoi}
        <span className="font-black tabular-nums text-foreground">
          {valeur} {unite}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={valeur}
        onChange={(e) => poser(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer"
        style={{ accentColor: "var(--candy-gold)" }}
      />
    </label>
  );
}

export function ScoreSimulator() {
  const [secondes, setSecondes] = useState(4);
  const [limite, setLimite] = useState(15);
  const [serie, setSerie] = useState(1);
  const [mise, setMise] = useState<Confidence>("medium");

  const detail = questionPoints(secondes * 1000, limite * 1000, serie, mise);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="candy-panel flex flex-col gap-4 px-5 py-4">
        <Reglage quoi="Répondu au bout de" valeur={secondes} unite="s" min={0} max={limite} poser={setSecondes} />
        <Reglage quoi="Chrono de la question" valeur={limite} unite="s" min={5} max={40} poser={setLimite} />
        <Reglage quoi="Série en cours" valeur={serie} unite="bonnes" min={1} max={12} poser={setSerie} />
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Certitude annoncée</span>
          <select
            value={mise}
            onChange={(e) => setMise(e.target.value as Confidence)}
            className="rounded-xl border-[3px] border-border bg-card px-3 py-2 text-sm"
          >
            {CONFIDENCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.emoji} {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="candy-card flex flex-col gap-2 p-5 text-sm">
        <p className="candy-title text-5xl" style={{ color: "var(--candy-gold)" }}>
          {detail.points}
        </p>
        <p className="mb-2 text-xs text-muted-foreground">points pour cette réponse</p>
        {[
          ["base", `${detail.base}`],
          ["vitesse", `+${detail.speed} · ${Math.round(detail.speedFraction * 100)} % du chrono restant`],
          ["série", `×${detail.comboMultiplier.toFixed(2)} · ${detail.combo} d'affilée`],
          ["certitude", `×${detail.confidenceMultiplier.toFixed(2)}`],
        ].map(([quoi, valeur]) => (
          <p key={quoi} className="flex items-baseline justify-between border-b border-border py-1.5 last:border-0">
            <span className="text-muted-foreground">{quoi}</span>
            <span className="font-bold tabular-nums">{valeur}</span>
          </p>
        ))}
      </div>
    </div>
  );
}
