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
 * Ici le libellé passe à GAUCHE de son réglage, et les réglages se rangent
 * côte à côte : la rangée tient sur une ligne, et la place rendue va à ce
 * qu'on vient faire. Les commandes elles-mêmes ne changent pas — c'est le même
 * `Stepper`, avec son clavier et sa manette.
 */
export function RangeeDeReglages({
  titre,
  colonnes = 3,
  children,
}: {
  titre: string;
  /**
   * Combien de réglages la rangée porte.
   *
   * Donné plutôt que deviné : une grille à trois colonnes qui n'en remplit que
   * deux rétrécit ses cellules pour rien, et le sélecteur de matières s'y
   * retrouvait tronqué en « Toutes le… ».
   */
  colonnes?: 2 | 3;
  children: ReactNode;
}) {
  return (
    <div className="candy-panel p-4">
      <h2 className="mb-3 text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">{titre}</h2>
      {/* Le dernier réglage prend la place qui reste : à trois colonnes égales,
          le sélecteur de matières se retrouvait tronqué en « Toutes le… »
          pendant que deux compteurs à deux chiffres gardaient la leur. */}
      <div
        className={
          colonnes === 3
            ? "grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-[auto_auto_minmax(0,1fr)]"
            : "grid gap-x-5 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]"
        }
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Un réglage : son nom, puis sa commande.
 *
 * `<label>` quand la commande a un nom accessible à elle (un `Stepper` porte
 * `role="spinbutton"`), `<div>` quand c'est un bouton — un libellé autour d'un
 * bouton lui vole son nom, ce que le sélecteur de matières a déjà appris.
 */
export function Reglage({
  nom,
  children,
  enveloppe = "label",
}: {
  nom: string;
  children: ReactNode;
  enveloppe?: "label" | "div";
}) {
  const Enveloppe = enveloppe;
  return (
    <Enveloppe className="flex items-center gap-3">
      <span className="shrink-0 text-xs font-bold text-muted-foreground">{nom}</span>
      <span className="ml-auto block min-w-0 flex-1">{children}</span>
    </Enveloppe>
  );
}
