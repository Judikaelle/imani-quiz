"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { titleOf } from "@/lib/nav/routes";

/** L'élément qui reçoit le focus à l'arrivée — posé par app/layout.tsx. */
export const CONTENU_ID = "contenu";

/**
 * Le changement d'écran, dit et rendu au clavier.
 *
 * Une navigation côté client ne recharge pas le document : le titre change,
 * mais rien ne l'annonce, et le focus reste accroché au lien qu'on vient de
 * quitter — la touche Tab suivante repart donc du menu précédent, sur un
 * écran qui n'existe plus. Deux gestes le corrigent : nommer l'écran dans une
 * région vivante, et poser le focus sur le contenu.
 *
 * Rien au premier rendu : arriver sur une page et s'entendre annoncer son nom
 * fait doublon avec ce que le navigateur dit déjà de lui-même.
 */
export function RouteAnnouncer() {
  const pathname = usePathname();
  const [annonce, setAnnonce] = useState("");

  // L'ajustement se fait au rendu, pas dans un effet : c'est l'état dérivé
  // d'une valeur qui change, et la configuration eslint refuse setState dans
  // un effet.
  const [dernier, setDernier] = useState(pathname);
  const change = dernier !== pathname;
  if (change) {
    setDernier(pathname);
    setAnnonce(titleOf(pathname));
  }

  // Le focus, lui, est un effet de bord sur le DOM : il attend le rendu.
  const premier = useRef(true);
  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    document.getElementById(CONTENU_ID)?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {annonce}
    </div>
  );
}
