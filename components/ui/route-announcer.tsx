"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { CONTENU_ID, titleOf } from "@/lib/nav/routes";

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
  const t = useT();
  const [annonce, setAnnonce] = useState("");

  // L'ajustement se fait au rendu, pas dans un effet : c'est l'état dérivé
  // d'une valeur qui change, et la configuration eslint refuse setState dans
  // un effet.
  const [dernier, setDernier] = useState(pathname);
  const change = dernier !== pathname;
  if (change) {
    setDernier(pathname);
    setAnnonce(titleOf(pathname, t));
  }

  // Le focus, lui, est un effet de bord sur le DOM : il attend le rendu.
  //
  // `useLayoutEffect` et non `useEffect` : un effet passif peut attendre la
  // fin d'une transition d'écran, 300 ms environ. Entre-temps, la manette avait
  // posé son curseur sur la première entrée et l'on avait déjà descendu
  // d'un cran — puis <main> reprenait le focus, et le curseur revenait en
  // haut (parcours manette, Firefox, 6 fois sur 8 le 6 décembre 2026).
  const premier = useRef(true);
  useLayoutEffect(() => {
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
