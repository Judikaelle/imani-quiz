"use client";

import { type CSSProperties, useId, useMemo } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { type Cadrage, svgDeFigure } from "@/lib/figure/dessin";
import { decalageDeVie, decrireFigure, type Figure, figureDe } from "@/lib/figure/figure";
import { emoteBoucle } from "@/lib/figure/emotes";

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
  decalage = 0,
  abimee = false,
  emote,
}: {
  figure: Figure;
  className?: string;
  cadrage?: Cadrage;
  /** Dit la figure aux lecteurs d'écran ; sans, elle est décorative. */
  label?: string | true;
  vivante?: boolean;
  ombre?: boolean;
  /** En secondes : où en sont ses animations quand elle est vivante — voir `decalageDeVie`. */
  decalage?: number;
  /** Les accessoires abîmés — une personne éliminée en royale (lib/figure/dessin.ts). */
  abimee?: boolean;
  /** L'emote qu'elle joue en ce moment — l'emoji, tel quel. Vide, pas de boucle. */
  emote?: string | null;
}) {
  const id = useId();
  const t = useT();
  const noms = t.collection.figure;
  const svg = useMemo(
    () =>
      svgDeFigure(figure, {
        id: `f${id}`,
        cadrage,
        vivant: vivante,
        ombre,
        label: label === true ? decrireFigure(figure, noms) : label,
        abimee,
      }),
    [figure, id, cadrage, vivante, ombre, label, abimee, noms],
  );
  // `boucle` est déjà le nom du @keyframes (« emote-salue ») : globals.css le
  // lit dans --emote-boucle, sous `.figure[data-emote]`.
  const boucle = emote ? emoteBoucle(emote) : "";
  const style = {
    ...(decalage ? { "--vie-decalage": `-${decalage.toFixed(2)}s` } : {}),
    ...(boucle ? { "--emote-boucle": boucle } : {}),
  } as CSSProperties;
  return (
    <span
      className={`figure ${className}`}
      style={style}
      data-figure-svg=""
      data-emote={boucle ? (emote ?? undefined) : undefined}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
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
  vivante = false,
  abimee = false,
  emote,
}: {
  avatar: string | null | undefined;
  joueur: string;
  className?: string;
  cadrage?: Cadrage;
  label?: string | true;
  /**
   * Vivante pendant une question : elle respire, cligne et regarde ailleurs,
   * chacune à son heure — une table figée avait l'air d'attendre un bug.
   */
  vivante?: boolean;
  /** Les accessoires abîmés : une personne éliminée en royale. */
  abimee?: boolean;
  /** L'emote qu'elle joue en ce moment — l'emoji, tel quel. */
  emote?: string | null;
}) {
  const figure = useMemo(() => figureDe(avatar, joueur), [avatar, joueur]);
  return (
    <FigureSvg
      figure={figure}
      className={className}
      cadrage={cadrage}
      label={label}
      vivante={vivante}
      decalage={vivante ? decalageDeVie(joueur) : 0}
      abimee={abimee}
      emote={emote}
    />
  );
}
