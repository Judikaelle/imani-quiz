"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { logout } from "@/app/login/actions";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";

/**
 * « Se déconnecter », et la question qui le précède.
 *
 * Le bouton partait au premier A, vers un écran de connexion qui ne propose
 * que des champs à remplir — ce que la manette ne sait pas faire. La personne
 * qui joue à la manette seule restait dehors jusqu'à trouver un clavier.
 * Audit d'accessibilité du 20 novembre 2026.
 *
 * La confirmation fait comme « Quitter la partie ? » : le choix sûr a le focus
 * et la cible de la manette, Échap et B referment.
 */
export function BoutonSeDeconnecter() {
  const [confirmer, setConfirmer] = useState(false);
  const fenetre = useRef<HTMLDivElement>(null);
  usePiegeAFocus(fenetre, confirmer);

  useEffect(() => {
    if (!confirmer) return;
    const annuler = () => setConfirmer(false);
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") annuler();
    };
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:fermer", annuler);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:fermer", annuler);
    };
  }, [confirmer]);

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmer(true)}
        className="candy-btn self-start px-5 py-2.5 text-sm"
        style={{ background: "transparent", borderColor: "var(--border)", boxShadow: "none", color: "var(--muted-foreground)" }}
      >
        🚪 Se déconnecter
      </button>

      {confirmer &&
        createPortal(
          <div
            ref={fenetre}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titre-deconnexion"
            aria-describedby="note-deconnexion"
            className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-6"
          >
            <div className="candy-card max-w-md p-8 text-center">
              <p id="titre-deconnexion" className="candy-title mb-2 text-3xl">
                Se déconnecter ?
              </p>
              <p id="note-deconnexion" className="mb-7 text-sm text-muted-foreground">
                Pour revenir, il faudra taper ton identifiant et ton mot de passe — au clavier.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  autoFocus
                  data-gamepad-default=""
                  onClick={() => setConfirmer(false)}
                  className="candy-btn bg-card px-6 py-3 text-base"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="candy-btn px-6 py-3 text-base text-[var(--candy-ink)]"
                  style={{ background: "var(--candy-lose)", borderColor: "var(--candy-p2-deep)" }}
                >
                  Se déconnecter
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
