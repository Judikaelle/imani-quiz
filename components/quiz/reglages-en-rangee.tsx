"use client";

import type { ReactNode } from "react";

/**
 * Les réglages d'un écran de configuration, sur une rangée.
 *
 * Ils étaient empilés en colonne, chacun sous son libellé : trois blocs hauts
 * qui occupaient le haut de l'écran, au-dessus du bouton qui lance vraiment la
 * partie. On changeait rarement l'un d'eux, et ils étaient pourtant ce qu'on
 * voyait en premier.
 *
 * Ici le libellé passe à GAUCHE de sa commande, et les réglages se rangent
 * côte à côte. Deux par ligne et non trois : depuis que les valeurs s'affichent
 * toutes en crans, un réglage occupe la largeur de ses choix et non celle du
 * choix retenu — trois n'entraient plus qu'en se rognant l'un l'autre, et le
 * sélecteur de matières finissait à « T… ».
 */
export function RangeeDeReglages({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="candy-panel p-4">
      <h2 className="mb-3 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">{titre}</h2>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{children}</div>
    </div>
  );
}

/**
 * Un réglage : son nom, puis sa commande.
 *
 * `<label>` quand la commande a un nom accessible à elle (un `Stepper` porte
 * `role="spinbutton"`), `<div>` quand c'est un bouton ou un groupe qui se nomme
 * lui-même — un libellé autour de l'un d'eux lui vole son nom, ce que le
 * sélecteur de matières a déjà appris.
 */
export function Reglage({
  nom,
  children,
  enveloppe = "label",
  seul = false,
}: {
  nom: string;
  children: ReactNode;
  enveloppe?: "label" | "div";
  /**
   * Ce réglage prend la ligne entière.
   *
   * Pour celui qui reste quand les autres vont par paires — le sélecteur de
   * matières, dont le libellé s'allonge avec ce qu'on coche et qui a donc tout
   * à gagner à ne pas partager sa ligne.
   */
  seul?: boolean;
}) {
  const Enveloppe = enveloppe;
  return (
    <Enveloppe className={`flex items-center gap-3${seul ? " sm:col-span-2" : ""}`}>
      <span className="shrink-0 text-xs font-bold text-muted-foreground">{nom}</span>
      <span className="ml-auto block min-w-0 flex-1">{children}</span>
    </Enveloppe>
  );
}
