"use client";

import { type RefObject, useEffect, useRef } from "react";
import { FENETRES_MODALES } from "./fenetres";

/**
 * Garde le focus à l'intérieur d'une fenêtre modale, et le rend en partant.
 *
 * `aria-modal="true"` est une promesse faite aux technologies d'assistance :
 * derrière moi, rien n'existe. Le menu de pause la faisait sans la tenir — la
 * tabulation en sortait au bout de trois pressions et continuait sur la page
 * du dessous, qu'on ne voit pas. Au clavier, on se retrouvait à activer des
 * boutons invisibles.
 *
 * Deux choses, donc : le focus reste dans la fenêtre (voir armerLePiege), et
 * il revient d'où il venait quand elle se referme. La seconde compte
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

/**
 * Le piège lui-même, sans React : il ne touche qu'au document qu'on lui
 * donne, ce qui permet de le jouer dans un test avec un document en carton
 * (lib/a11y/piege-a-focus.test.ts).
 *
 * Il ne faisait que boucler la tabulation, et seulement aux deux bords — ce
 * qui supposait le focus déjà dedans. Ce n'était pas toujours vrai : la fiche
 * d'un autocollant de l'Album s'ouvrait le focus resté sur la case cliquée,
 * derrière le voile, et Tab continuait dans les cases cachées ; dans le tuto,
 * « ‹ Retour » disparaissait sous le focus, qui tombait sur <body>. Le test
 * qui le gardait ne lisait que la présence de `usePiegeAFocus(` dans le
 * fichier. Audit d'accessibilité du 20 novembre 2026.
 *
 * Trois gestes, donc :
 * - à l'armement, il FAIT ENTRER le focus, s'il n'y est pas déjà — par la
 *   cible que la fenêtre désigne à la manette (`data-gamepad-default`), sinon
 *   par son premier élément ;
 * - un focus qui arrive dehors est RAMENÉ, là où il était dans la fenêtre ;
 * - Tab boucle aux bords, et fait entrer un focus qui n'est pas dedans.
 *
 * Une autre fenêtre ouverte par-dessus garde son focus : on ne le lui reprend
 * jamais, sans quoi deux pièges se le renverraient sans fin.
 *
 * @param boite la boîte telle qu'elle est à l'instant — une référence React
 *              peut changer d'élément sans que la fenêtre se referme
 * @returns de quoi désarmer le piège
 */
export function armerLePiege(boite: () => HTMLElement | null, doc: Document): () => void {
  const dedans = (el: unknown): boolean => {
    const b = boite();
    return !!b && !!el && b.contains(el as Node);
  };
  const dansUneAutreFenetre = (el: unknown): boolean => {
    const b = boite();
    const fenetre = (el as Element | null)?.closest?.(FENETRES_MODALES) ?? null;
    return !!b && !!fenetre && fenetre !== b && !fenetre.contains(b) && !b.contains(fenetre);
  };
  const cibles = (): HTMLElement[] => Array.from(boite()?.querySelectorAll<HTMLElement>(FOCALISABLES) ?? []);
  const entree = (): HTMLElement | null => {
    const toutes = cibles();
    return toutes.find((el) => el.hasAttribute("data-gamepad-default")) ?? toutes[0] ?? null;
  };
  /** Le dernier élément de la fenêtre à avoir eu le focus : c'est là qu'on le ramène. */
  let dernierDedans: HTMLElement | null = null;

  const auFocus = (e: FocusEvent) => {
    if (dedans(e.target)) {
      dernierDedans = e.target as HTMLElement;
      return;
    }
    if (!boite() || dansUneAutreFenetre(e.target)) return;
    (dernierDedans && dedans(dernierDedans) ? dernierDedans : entree())?.focus();
  };

  const auClavier = (e: KeyboardEvent) => {
    if (e.key !== "Tab") return;
    const toutes = cibles();
    if (toutes.length === 0) return;
    const actif = doc.activeElement;
    if (dansUneAutreFenetre(actif)) return;
    const premier = toutes[0];
    const dernier = toutes[toutes.length - 1];
    // Dehors — sur <body>, ou resté derrière le voile : on entre par le bord
    // d'où l'on arrive.
    if (!dedans(actif)) {
      e.preventDefault();
      (e.shiftKey ? dernier : premier).focus();
    }
    // Dedans, on ne détourne que les deux bords : au milieu, le navigateur
    // fait exactement ce qu'il faut, et mieux que nous.
    else if (!e.shiftKey && actif === dernier) {
      e.preventDefault();
      premier.focus();
    } else if (e.shiftKey && actif === premier) {
      e.preventDefault();
      dernier.focus();
    }
  };

  doc.addEventListener("focusin", auFocus);
  doc.addEventListener("keydown", auClavier);
  const actif = doc.activeElement;
  if (dedans(actif)) dernierDedans = actif as HTMLElement;
  else if (!dansUneAutreFenetre(actif)) entree()?.focus();

  return () => {
    doc.removeEventListener("focusin", auFocus);
    doc.removeEventListener("keydown", auClavier);
  };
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

    // Une fenêtre montée déjà ouverte — la fiche de l'Album — n'a rien noté :
    // le focus est encore sur ce qui l'a ouverte, et c'est là qu'il reviendra.
    const avant = document.activeElement as HTMLElement | null;
    if (!precedent.current && avant && avant !== document.body && !ici?.contains(avant) && !avant.closest(FENETRES_MODALES)) {
      precedent.current = avant;
    }

    const desarmer = armerLePiege(() => boite.current, document);
    return () => {
      desarmer();
      // `isConnected` : l'élément d'où l'on venait peut avoir disparu avec
      // l'écran, et rendre le focus à un nœud détaché ne fait rien de bon.
      const avant = precedent.current;
      const autre = Array.from(document.querySelectorAll('[aria-modal="true"]')).some((m) => m !== ici && !ici?.contains(m));
      if (rendreLeFocus(avant, autre)) avant!.focus();
    };
  }, [boite, actif]);
}
