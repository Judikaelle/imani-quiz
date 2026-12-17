"use client";

import { useState } from "react";
import { enTexte } from "@/lib/apparence";
import { useEtapeDArrivee } from "@/components/arrivee/etape-d-arrivee";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { CONFIDENCE_BONUS_CORRECT, CONFIDENCE_BONUS_WRONG } from "@/lib/duel/scoring";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * L'essai de l'accueil public : une vraie question, la mise sur sa certitude,
 * et ce qu'elle rapporte ou coûte — le cœur du jeu, compris en trois clics
 * avant d'avoir donné un pseudo. Le barème est celui des parties
 * (lib/duel/scoring.ts), pour que l'essai ne promette rien de faux.
 */
export function Essai() {
  const t = useT();
  const e = t.accueil.essai;
  const [choix, setChoix] = useState<number | null>(null);
  const [mise, setMise] = useState<Confidence | null>(null);
  useEtapeDArrivee("essai", mise !== null);

  const juste = choix === e.bonne;
  const bonus = mise === null ? 0 : (juste ? CONFIDENCE_BONUS_CORRECT : CONFIDENCE_BONUS_WRONG)[mise];
  const verdict =
    mise === null
      ? null
      : `${juste ? e.juste : e.rate} ${bonus === 0 ? e.neutre : (bonus > 0 ? e.rapporte : e.coute)(e.points(bonus))}`;

  return (
    <section aria-labelledby="essai" className="candy-card flex flex-col gap-5 p-6 sm:p-7 lg:rotate-[1.5deg]">
      <h2 id="essai" className="text-sm font-black text-muted-foreground">
        {e.titre}
      </h2>
      <p className="text-2xl font-black leading-snug">{e.question}</p>

      <div className="grid grid-cols-2 gap-3">
        {e.choix.map((c, i) => {
          const revele = mise !== null;
          const couleur = revele && i === e.bonne ? "var(--candy-win)" : revele && i === choix ? "var(--candy-lose)" : undefined;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setChoix(i)}
              disabled={revele}
              aria-pressed={choix === i}
              className="candy-btn px-4 py-3 text-base"
              style={{
                background: choix === i && !revele ? "var(--candy-p1)" : "var(--card)",
                borderColor: couleur ?? (choix === i ? "var(--candy-p1-deep)" : "var(--border)"),
                color: enTexte(couleur),
              }}
            >
              {revele && i === e.bonne ? "✓ " : revele && i === choix ? "✗ " : ""}
              {c}
            </button>
          );
        })}
      </div>

      {choix !== null && mise === null && (
        <div className="flex flex-col gap-3">
          <p className="font-black">{e.miser}</p>
          <div className="flex flex-wrap gap-2">
            {CONFIDENCE_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => setMise(o.value)}
                className="candy-btn flex items-center gap-1.5 px-3 py-2 text-sm"
                style={{ background: "var(--card)", borderColor: "var(--candy-gold)" }}
              >
                <span aria-hidden="true">{o.emoji}</span>
                {t.commun.certitudes[o.value]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div aria-live="polite" className="flex flex-col gap-3">
        {verdict && (
          <>
            <p className="text-lg font-black" style={{ color: juste ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
              {verdict}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">{e.pourquoi}</p>
            <button
              type="button"
              onClick={() => {
                setChoix(null);
                setMise(null);
              }}
              className="self-start text-sm font-bold text-muted-foreground underline"
            >
              {e.rejouer}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
