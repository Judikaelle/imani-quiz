"use client";

import { useEffect, useId } from "react";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";

/**
 * Les deux objets dont l'écran Options est fait : une bascule, un curseur.
 *
 * Ils vivaient dans le panneau lui-même, qui portait aussi ses sept blocs.
 * Séparés, ils servent les cinq rubriques sans que l'une puisse en dessiner
 * une variante à elle.
 */

/** Interrupteur à bascule — le même objet quel que soit le réglage qu'il porte. */
export function Toggle({
  on,
  onChange,
  label,
  hint,
  icon,
  tone,
  nu,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
  hint: string;
  icon: string;
  tone: string;
  /**
   * Sans la carte, pour les bascules posées à l'intérieur d'une autre.
   *
   * Une carte dans une carte donne deux cadres pour un seul objet, et le
   * réglage a l'air d'appartenir à un ailleurs. Debout tout seul, un
   * interrupteur est une carte ; rangé dans une, c'est une ligne.
   */
  nu?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={on}
      className={
        nu
          ? "flex w-full items-center gap-4 text-left"
          : "candy-card flex w-full items-center gap-4 px-6 py-5 text-left transition-colors"
      }
      style={{ borderColor: !nu && on ? tone : undefined }}
    >
      <span className="text-3xl leading-none">{icon}</span>
      <span className="flex-1">
        <span className="block text-lg font-black">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <span
        className="flex h-11 w-[4.5rem] shrink-0 items-center rounded-full border-[3px] p-1 transition-colors"
        style={{ borderColor: on ? tone : "var(--border)", background: on ? `color-mix(in srgb, ${tone} 22%, transparent)` : "var(--accent)" }}
      >
        <span
          className="size-7 rounded-full transition-transform"
          style={{ background: on ? tone : "var(--muted-foreground)", transform: on ? "translateX(1.75rem)" : "none" }}
        />
      </span>
    </button>
  );
}

/** Même pas que les curseurs de la barre de jeu, pour que la manette réagisse pareil partout. */
const VOLUME_STEP = 0.1;

export function Slider({
  value,
  onChange,
  label,
  icon,
  tone,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  icon: string;
  tone: string;
  disabled?: boolean;
}) {
  // Sans cet enregistrement, les gâchettes ne feraient rien ici — alors que
  // la rubrique Manette, sur ce même écran, annonce qu'elles règlent un
  // curseur.
  const adjustId = useId();
  useEffect(
    () => registerAdjustable(adjustId, (delta) => onChange(Math.min(1, Math.max(0.05, value + delta * VOLUME_STEP)))),
    [adjustId, onChange, value],
  );

  // L'intitulé est un vrai <label> (audit du 20 novembre 2026) : c'était un
  // <span>, et cliquer dessus ne faisait rien.
  const id = useId();

  return (
    <div style={{ opacity: disabled ? 0.45 : 1 }}>
      <div className="mb-1 flex items-center gap-3">
        <span className="text-xl leading-none" aria-hidden="true">
          {icon}
        </span>
        <label htmlFor={id} className="text-sm font-bold">
          {label}
        </label>
        <span className="ml-auto text-xs font-black text-muted-foreground">{Math.round(value * 100)}&nbsp;%</span>
      </div>
      <input
        id={id}
        type="range"
        min={0.05}
        max={1}
        step={0.05}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        data-adjust-id={adjustId}
        // accent-color natif, comme les curseurs de la barre de jeu : le même
        // objet d'un écran à l'autre, plutôt qu'un pouce redessiné ici seul.
        // 44 px de haut et non 6 : la piste native reste fine, mais le clic
        // prend sur toute la boîte — la bande de 6 px était trop étroite pour
        // une main qui tremble ou un doigt.
        className="h-11 w-full cursor-pointer disabled:cursor-default"
        style={{ accentColor: tone }}
      />
    </div>
  );
}

/**
 * Une correspondance touche → action, telle que Manette et Clavier
 * l'affichent.
 *
 * Les deux rubriques disent la même chose de deux façons d'entrer dans le
 * jeu : autant qu'elles la disent avec le même objet.
 */
export function TableauDesTouches({ lignes }: { lignes: readonly (readonly [string, string])[] }) {
  return (
    <dl className="text-sm">
      {lignes.map(([touche, action]) => (
        <div key={touche} className="flex justify-between gap-6 border-b border-border py-2.5 last:border-0">
          <dt className="text-muted-foreground">{touche}</dt>
          <dd className="text-right font-bold">{action}</dd>
        </div>
      ))}
    </dl>
  );
}
