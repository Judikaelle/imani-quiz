"use client";

import { useState } from "react";
import { questionPoints } from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * Le barème, manipulable.
 *
 * Ce qu'une réponse rapporte tient à cinq termes qui s'additionnent, et à un
 * sixième qui retranche — la saignée du temps. Régler la sensation d'un quiz
 * demande de voir ce que vaut une réponse rapide mais prudente contre une
 * réponse lente et assumée, et ce que coûte une hésitation de dix secondes.
 *
 * C'est la vraie fonction du jeu qui calcule, pas une copie : un barème
 * recopié ici dériverait du sien sans qu'on le voie.
 */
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
  const [juste, setJuste] = useState(true);
  const [vitesse, setVitesse] = useState(false);

  const detail = questionPoints({
    correct: juste,
    confidence: mise,
    combo: juste ? serie : 0,
    speedBonus: juste && vitesse,
    answeredAtMs: secondes * 1000,
    limitMs: limite * 1000,
  });

  const bascule = (actif: boolean, ton: string) => ({
    background: actif ? ton : "var(--card)",
    borderColor: actif ? ton : "var(--border)",
    color: actif ? "#fff" : "var(--muted-foreground)",
  });

  const termes: [string, string][] = [
    ["base", `+${detail.base}`],
    [juste ? "bonne réponse" : "mauvaise réponse", `+${detail.correctBonus}`],
    ["certitude", `${detail.confidenceBonus >= 0 ? "+" : ""}${detail.confidenceBonus}`],
    ["vitesse", `+${detail.speedBonus}`],
    ["série", `+${detail.comboBonus}`],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="candy-panel flex flex-col gap-4 px-5 py-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setJuste((v) => !v)}
            className="candy-btn px-4 py-2 text-sm"
            style={bascule(true, juste ? "var(--candy-win)" : "var(--candy-lose)")}
          >
            {juste ? "bonne réponse" : "mauvaise réponse"}
          </button>
          <button
            type="button"
            onClick={() => setVitesse((v) => !v)}
            disabled={!juste}
            className="candy-btn px-4 py-2 text-sm disabled:opacity-40"
            style={bascule(vitesse && juste, "var(--candy-p1)")}
            title="Ne tombe que si les deux ont juste"
          >
            le plus rapide
          </button>
        </div>

        <Reglage quoi="Répondu au bout de" valeur={secondes} unite="s" min={0} max={limite + 30} poser={setSecondes} />
        <Reglage quoi="Chrono de la question" valeur={limite} unite="s" min={5} max={40} poser={setLimite} />
        <Reglage quoi="Série en cours" valeur={serie} unite="bonnes" min={1} max={8} poser={setSerie} />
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
        {termes.map(([quoi, valeur]) => (
          <p key={quoi} className="flex items-baseline justify-between border-b border-border py-1.5">
            <span className="text-muted-foreground">{quoi}</span>
            <span className="font-bold tabular-nums">{valeur}</span>
          </p>
        ))}
        {detail.saignee > 0 && (
          <p className="flex items-baseline justify-between py-1.5" style={{ color: "var(--candy-lose-texte)" }}>
            <span>saignée · {(detail.retardMs / 1000).toFixed(0)} s de retard</span>
            <span className="font-bold tabular-nums">−{detail.saignee}</span>
          </p>
        )}
        {detail.saignee > 0 && (
          <p className="text-xs text-muted-foreground">
            Prélevée sur le score courant, pas sur la question : net {detail.points - detail.saignee}.
          </p>
        )}
      </div>
    </div>
  );
}
