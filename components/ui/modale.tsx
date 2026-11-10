"use client";

import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { useEffect, useRef } from "react";

/**
 * Une fenêtre par-dessus l'écran, sans le quitter.
 *
 * Née pour le Banc d'essai — le tableau d'une partie ne tenait pas dans son
 * panneau, et l'ouvrir ailleurs faisait perdre la scène de vue, or c'est en la
 * regardant qu'on décide de ce qu'on veut y voir. Le récapitulatif de fin a le
 * même besoin pour les signalements, d'où ce composant partagé.
 *
 * `<dialog>` natif plutôt qu'un `<div>` par-dessus : il porte la couche du
 * dessus, le fond inerte et le retour au focus précédent sans qu'on ait à les
 * réécrire, et sa touche Échap est celle que tout le monde essaie.
 */
export function Modale({
  titre,
  ouverte,
  onFermer,
  children,
}: {
  titre: string;
  ouverte: boolean;
  onFermer: () => void;
  children: React.ReactNode;
}) {
  const boite = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = boite.current;
    if (!d) return;
    if (ouverte && !d.open) d.showModal();
    if (!ouverte && d.open) d.close();
  }, [ouverte]);

  // B à la manette : même sortie que la croix et Échap.
  useEffect(() => {
    if (!ouverte) return;
    window.addEventListener("duel:fermer", onFermer);
    return () => window.removeEventListener("duel:fermer", onFermer);
  }, [ouverte, onFermer]);

  return (
    <dialog
      ref={boite}
      aria-label={titre}
      // `close` couvre les deux sorties — le bouton et la touche Échap — et
      // c'est ce qui garde l'état du parent d'accord avec la fenêtre.
      onClose={onFermer}
      // Un clic sur le fond ferme, comme partout ailleurs. La cible n'est le
      // dialogue lui-même que lorsqu'on tape à côté de son contenu.
      onClick={(e) => {
        if (e.target === boite.current) onFermer();
      }}
      className="m-auto max-h-[85dvh] w-[min(56rem,92vw)] overflow-y-auto rounded-2xl border-[3px] border-border bg-card p-6 text-foreground backdrop:bg-black/60"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-xl font-black">{titre}</h2>
        <CroixDeFermeture onFermer={onFermer} />
      </div>
      {/*
        Rien n'est monté tant que la fenêtre est fermée : les réglages à crans
        s'inscrivent auprès de la manette dès qu'ils existent, et une dizaine
        de cibles invisibles dans un dialogue clos donneraient une navigation
        qui se perd dans le vide.
      */}
      {ouverte && children}
    </dialog>
  );
}
