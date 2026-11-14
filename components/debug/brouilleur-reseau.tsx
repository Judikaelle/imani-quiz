"use client";

import { useEffect, useState } from "react";
import { brouillerReseau, EVENEMENT_RESEAU, RESEAU_NORMAL, reglerReseau, reseauBrouille, reseauMemorise } from "@/lib/debug/reseau";

/**
 * Le brouilleur du mode debug, réinstallé sur chaque page de l'onglet.
 *
 * Monté à la racine : c'est ce qui permet au réglage posé dans l'onglet
 * Système d'atteindre la partie qu'on ouvre ensuite — voir reseauMemorise.
 * Et une bande le dit, partout où il agit, avec de quoi le retirer sur place :
 * un réseau lent qu'on a oublié d'avoir réglé ressemble exactement à un bug.
 *
 * Rien n'est installé tant que personne ne l'a demandé depuis le debug, qui
 * est fermé aux comptes de démonstration.
 */
export function BrouilleurReseau() {
  const [actif, setActif] = useState(false);

  useEffect(() => {
    const memorise = reseauMemorise();
    if (memorise !== RESEAU_NORMAL) reglerReseau(memorise);
    const suivre = () => setActif(reseauBrouille());
    suivre();
    window.addEventListener(EVENEMENT_RESEAU, suivre);
    return () => window.removeEventListener(EVENEMENT_RESEAU, suivre);
  }, []);

  if (!actif) return null;
  return (
    <div
      role="status"
      className="fixed bottom-3 right-3 z-[70] flex items-center gap-3 rounded-xl border-[3px] px-3 py-2 text-xs font-black"
      style={{ background: "var(--card)", borderColor: "var(--candy-lose)", color: "var(--candy-lose-texte)" }}
    >
      <span>⚠ Réseau brouillé (debug)</span>
      <button type="button" onClick={() => brouillerReseau(RESEAU_NORMAL)} className="candy-btn bg-card px-2.5 py-1 text-xs">
        Rétablir le réseau
      </button>
    </div>
  );
}
