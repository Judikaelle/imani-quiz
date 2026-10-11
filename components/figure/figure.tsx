"use client";

import { useId, useMemo } from "react";
import { type Cadrage, svgDeFigure } from "@/lib/figure/dessin";
import { decrireFigure, type Figure, figureDe } from "@/lib/figure/figure";

/**
 * Une figure, à la taille de sa boîte : `className` la donne (`size-10`,
 * `size-[1.15em]` pour remplacer un emoji dans du texte).
 *
 * Le dessin vient de lib/figure/dessin.ts, en texte : seules des valeurs du
 * catalogue y entrent, et l'identifiant de React nomme son dégradé — deux
 * figures d'une même page ne se volent pas leurs couleurs.
 *
 * En petit, le cadrage est serré par défaut : le corps y grossit d'un
 * cinquième, au prix du haut des coiffes (choix de Pierre, 11 octobre 2026).
 */
export function FigureSvg({
  figure,
  className = "",
  cadrage = "serre",
  label,
  vivante = false,
  ombre = false,
}: {
  figure: Figure;
  className?: string;
  cadrage?: Cadrage;
  /** Dit la figure aux lecteurs d'écran ; sans, elle est décorative. */
  label?: string | true;
  vivante?: boolean;
  ombre?: boolean;
}) {
  const id = useId();
  const svg = useMemo(
    () =>
      svgDeFigure(figure, {
        id: `f${id}`,
        cadrage,
        vivant: vivante,
        ombre,
        label: label === true ? decrireFigure(figure) : label,
      }),
    [figure, id, cadrage, vivante, ombre, label],
  );
  return <span className={`figure ${className}`} data-figure-svg="" dangerouslySetInnerHTML={{ __html: svg }} />;
}

/**
 * La figure d'un joueur, depuis ce que la partie retient de lui : une figure
 * encodée, un ancien emoji, ou rien — voir `figureDe`.
 */
export function FigureDuJoueur({
  avatar,
  joueur,
  className,
  cadrage,
  label,
}: {
  avatar: string | null | undefined;
  joueur: string;
  className?: string;
  cadrage?: Cadrage;
  label?: string | true;
}) {
  const figure = useMemo(() => figureDe(avatar, joueur), [avatar, joueur]);
  return <FigureSvg figure={figure} className={className} cadrage={cadrage} label={label} />;
}
