"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * Garde le focus à l'intérieur d'une fenêtre modale, et le rend en partant.
 *
 * `aria-modal="true"` est une promesse faite aux technologies d'assistance :
 * derrière moi, rien n'existe. Le menu de pause la faisait sans la tenir — la
 * tabulation en sortait au bout de trois pressions et continuait sur la page
 * du dessous, qu'on ne voit pas. Au clavier, on se retrouvait à activer des
 * boutons invisibles.
 *
 * Deux choses, donc : la tabulation boucle sur les éléments de la fenêtre, et
 * le focus revient d'où il venait quand elle se referme. La seconde compte
 * autant : sans elle, refermer une pause renvoie le curseur au début du
 * document, et il faut retraverser tout l'écran.
 */
const FOCALISABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Rend-on le focus à l'élément d'où l'on venait, en refermant la fenêtre ?
 *
 * Non s'il a disparu. Et NON SI UNE AUTRE FENÊTRE MODALE VIENT DE S'OUVRIR :
 * elle a posé son propre focus, et le lui reprendre le renvoie derrière son
 * voile. C'est ce que faisait la pause en ouvrant « Quitter la partie ? » :
 * elle se refermait dans le même geste, rendait le focus à la proposition
 * d'avant, et une Entrée y répondait à une question cachée sous la
 * confirmation. À la manette, le curseur sorti de la fenêtre y rentrait par
 * son premier bouton — « Quitter ». Relevé par l'audit d'accessibilité du
 * 14 novembre 2026, et reproduit le même jour.
 */
export function rendreLeFocus(avant: { isConnected: boolean } | null, autreFenetreOuverte: boolean): boolean {
  return !!avant?.isConnected && !autreFenetreOuverte;
}

export function usePiegeAFocus(boite: RefObject<HTMLElement | null>, actif: boolean): void {
  /**
   * D'où l'on venait, retenu pendant que la fenêtre est fermée.
   *
   * Le lire à l'ouverture arrive trop tard : la fenêtre pose son propre focus
   * pendant la validation, avant que les effets ne tournent, si bien qu'on
   * mémorisait le bouton de fermeture — et qu'on « rendait » le focus à un
   * élément qui venait de disparaître.
   */
  const precedent = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (actif) return;
    const noter = () => {
      const vise = document.activeElement as HTMLElement | null;
      // Jamais un élément d'une fenêtre modale. Elle pose son focus pendant la
      // validation du rendu, avant que cet écouteur n'ait été retiré : sans
      // cette garde, on mémorisait son bouton de fermeture et l'on « rendait »
      // le focus à ce qui venait de disparaître.
      //
      // On regarde `aria-modal` et non le contenu de `boite` : à cet instant
      // précis, la référence n'est pas encore attachée — le focus arrive avant
      // elle — alors que l'attribut, lui, est déjà dans le document.
      if (vise?.closest('[aria-modal="true"]')) return;
      precedent.current = vise;
    };
    noter();
    document.addEventListener("focusin", noter);
    return () => document.removeEventListener("focusin", noter);
  }, [actif]);

  useEffect(() => {
    if (!actif) return;
    // La boîte telle qu'elle est à l'ouverture : au nettoyage, la référence
    // a pu changer, et il faut savoir quelle fenêtre on referme.
    const ici = boite.current;

    const auClavier = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const cibles = boite.current?.querySelectorAll<HTMLElement>(FOCALISABLES);
      if (!cibles || cibles.length === 0) return;
      const premier = cibles[0];
      const dernier = cibles[cibles.length - 1];
      // On ne détourne que les deux bords : au milieu, le navigateur fait
      // exactement ce qu'il faut, et mieux que nous.
      if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus();
      } else if (e.shiftKey && document.activeElement === premier) {
        e.preventDefault();
        dernier.focus();
      }
    };

    document.addEventListener("keydown", auClavier);
    return () => {
      document.removeEventListener("keydown", auClavier);
      // `isConnected` : l'élément d'où l'on venait peut avoir disparu avec
      // l'écran, et rendre le focus à un nœud détaché ne fait rien de bon.
      const avant = precedent.current;
      const autre = Array.from(document.querySelectorAll('[aria-modal="true"]')).some((m) => m !== ici && !ici?.contains(m));
      if (rendreLeFocus(avant, autre)) avant!.focus();
    };
  }, [boite, actif]);
}
