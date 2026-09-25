"use client";

import { useSyncExternalStore } from "react";

/**
 * Y a-t-il une partie en cours, là, maintenant ?
 *
 * L'adresse ne suffit pas à le dire : /duel/<id> désigne aussi bien une
 * question en train de tourner que le tableau des résultats d'un duel fini.
 * La barre système s'en tenait à la forme de l'URL, et demandait donc de
 * confirmer l'abandon d'une partie déjà terminée.
 *
 * Un petit magasin plutôt qu'un contexte : l'écran de jeu et la barre système
 * n'ont pas d'ancêtre commun autre que la racine, et c'est le même motif que
 * le volume principal dans lib/audio.ts.
 */
const EVENT = "duel:partie-en-cours";

let enCours = false;
let depart: string | null = null;

/**
 * Déclaré par l'écran qui possède la partie — DuelPlay pour un duel seul,
 * DuelMatchPlay pour un match. Un duel joué à l'intérieur d'un match ne le
 * déclare pas : sa manche peut être finie alors que le match continue.
 *
 * `consequence` : ce que partir coûterait, si l'écran le sait mieux que la
 * barre système — voir consequenceDuDepart dans lib/multi/regles.ts. Absente,
 * la barre dit ce qu'elle déduit de l'adresse.
 */
export function setPartieEnCours(valeur: boolean, consequence: string | null = null): void {
  const nouvelle = valeur ? consequence : null;
  if (valeur === enCours && nouvelle === depart) return;
  enCours = valeur;
  depart = nouvelle;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function lirePartieEnCours(): boolean {
  return enCours;
}

export function lireConsequenceDuDepart(): string | null {
  return depart;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

/** Faux au rendu serveur : une partie ne commence jamais avant l'hydratation. */
export function usePartieEnCours(): boolean {
  return useSyncExternalStore(subscribe, lirePartieEnCours, () => false);
}

/** Ce que partir coûterait, tel que l'écran de jeu l'a déclaré — null s'il n'a rien précisé. */
export function useConsequenceDuDepart(): string | null {
  return useSyncExternalStore(subscribe, lireConsequenceDuDepart, () => null);
}

/** Les statuts où quitter coûte quelque chose. */
export function statutEnJeu(statut: string | null | undefined): boolean {
  return statut === "waiting" || statut === "playing";
}
