"use client";

import { useCallback, useEffect, useId } from "react";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";

/**
 * Un réglage dont tous les choix sont à l'écran.
 *
 * Le pas-à-pas « ◀ 10 ▶ » cache trois valeurs derrière deux flèches : pour
 * passer de 5 à 20 il fallait cliquer trois fois, alors que les quatre
 * possibilités tiennent sur une ligne. Et ses deux flèches — bordure de 3 px,
 * ombre de 5 px, rayon de 2 rem — pesaient plus lourd que le nombre qu'elles
 * servaient, en donnant deux largeurs différentes selon la longueur de la
 * valeur affichée.
 *
 * Ici les crans sont visibles et cliquables d'un coup, et la largeur ne dépend
 * plus de ce qui est choisi mais de ce qui est proposé — deux réglages côte à
 * côte s'alignent donc enfin.
 *
 * LE CONTRAT DE LA MANETTE EST INTACT, et c'est la partie délicate.
 * L'enveloppe reste l'UNIQUE cible de navigation : elle seule est focalisable,
 * les crans en sortent par `tabIndex={-1}` tout en restant de vrais boutons
 * pour la souris. La gauche et la droite continuent donc de faire défiler les
 * valeurs au lieu de sauter d'un cran à l'autre comme sur trois cibles
 * distinctes — c'est exactement ce que `registerAdjustable` promet.
 *
 * Le rôle change, lui : un groupe dont toutes les options sont visibles est un
 * `radiogroup`, pas un `spinbutton`. Annoncer « incrémenteur, 10 » devant
 * quatre boutons visibles serait mentir sur ce qu'on a sous les yeux. Le focus
 * reste sur le groupe et désigne le cran courant par `aria-activedescendant`,
 * qui est la forme prévue pour un groupe à cible unique.
 */
export function Crans<T extends string | number>({
  value,
  options,
  label,
  nomDuCran,
  etiquette,
  desactive = false,
  onChange,
}: {
  value: T;
  options: readonly T[];
  label?: (value: T) => string;
  /**
   * Ce que ce cran est, quand ce qu'il affiche ne suffit pas à le dire.
   *
   * Un cran peut ne porter qu'un emoji — c'est le cas des niveaux de
   * confiance, dont les libellés tiendraient sur trois lignes. Un lecteur
   * d'écran annoncerait alors « 🎯 » et rien d'autre.
   */
  nomDuCran?: (value: T) => string;
  /**
   * Un réglage qui n'a pas lieu d'être ici — la confiance d'un joueur qui n'a
   * pas répondu. Il reste lisible et garde sa place, mais sort de la
   * navigation : un groupe qu'on peut atteindre et pas changer est un piège.
   */
  desactive?: boolean;
  /** Le nom du groupe : il vit à côté, pas dedans, donc il faut le lui dire. */
  etiquette: string;
  onChange: (value: T) => void;
}) {
  const id = useId();
  const index = options.indexOf(value);

  const move = useCallback(
    (delta: 1 | -1) => {
      const next = options[(index + delta + options.length) % options.length];
      onChange(next);
    },
    [index, options, onChange],
  );

  // Désactivé, il ne s'inscrit pas : la manette sauterait sur un réglage
  // qui ne répond pas.
  useEffect(() => (desactive ? undefined : registerAdjustable(id, move)), [id, move, desactive]);

  const cranId = (i: number) => `${id}-${i}`;

  return (
    <div
      tabIndex={desactive ? -1 : 0}
      data-adjust-id={desactive ? undefined : id}
      role="radiogroup"
      aria-label={etiquette}
      aria-disabled={desactive || undefined}
      aria-activedescendant={index >= 0 ? cranId(index) : undefined}
      onKeyDown={(e) => {
        if (desactive) return;
        const pas = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
        if (pas !== 0) {
          e.preventDefault();
          move(pas);
          return;
        }
        // Home et End vont aux extrémités, comme sur tout groupe de ce rôle.
        if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          onChange(options[e.key === "Home" ? 0 : options.length - 1]);
        }
      }}
      // `flex-wrap` plutôt qu'une largeur calculée par écran : les Playoffs
      // proposent six durées de manche là où le duel en propose quatre, et
      // six crans débordaient sur le réglage d'à côté. Ils se replient
      // maintenant sur une seconde ligne, dans leur propre cadre.
      className={`flex flex-wrap items-center gap-1 rounded-2xl border-[3px] border-foreground/15 bg-card p-1${desactive ? " opacity-40" : ""}`}
    >
      {options.map((option, i) => {
        const choisi = option === value;
        return (
          <button
            key={String(option)}
            id={cranId(i)}
            type="button"
            tabIndex={-1}
            role="radio"
            aria-checked={choisi}
            aria-label={nomDuCran?.(option)}
            title={nomDuCran?.(option)}
            disabled={desactive}
            onClick={() => onChange(option)}
            /*
              Pas de plancher en dur sur la largeur.
              Il y en avait un — 2.25rem — pour que « 5 » ne devienne pas une
              pastille ronde à côté d'un « 30 s » allongé. Mais poser un
              `min-width` écrase le `min-width: auto` qu'un élément de flexbox
              porte par défaut, et c'est lui qui empêche de rétrécir sous son
              propre texte : « Aléatoire par manche » s'y coupait en plein
              milieu. Le rembourrage donne la largeur aux libellés courts, et
              le défaut protège les longs.
            */
            className="flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-center text-sm font-black tabular-nums transition-colors duration-150"
            style={
              choisi
                ? { background: "var(--candy-p1)", color: "#06232c" }
                : { background: "transparent", color: "var(--muted-foreground)" }
            }
          >
            {label ? label(option) : option}
          </button>
        );
      })}
    </div>
  );
}
