"use client";

import { useSyncExternalStore } from "react";
import type { PlaceAuSalon } from "@/lib/nav/pause";

/**
 * Y a-t-il une partie en cours, là, maintenant ?
 *
 * L'adresse ne suffit pas à le dire : /multi/<id> désigne aussi bien une
 * question en train de tourner que le classement d'une partie finie.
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
 * Déclaré par l'écran qui possède la partie — MultiPlay pour une partie
 * seule, MultiMatchPlay pour un match. Une manche jouée à l'intérieur d'un
 * match ne le déclare pas : elle peut être finie alors que le match continue.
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

/**
 * Un salon est-il à l'écran, et qui le regarde ?
 *
 * Déclaré par SalonDePartie, lu par le menu de pause : au salon, rien ne
 * tourne encore, et la pause ne doit pas dire le contraire (voir
 * legendeDePause). Un magasin à part plutôt qu'un argument de plus à
 * `setPartieEnCours` : le salon est un état de l'écran, pas de la partie.
 */
const EVENT_SALON = "duel:salon";
let salon: PlaceAuSalon | null = null;

export function setSalon(valeur: PlaceAuSalon | null): void {
  if (valeur === salon) return;
  salon = valeur;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT_SALON));
}

function abonnerAuSalon(onChange: () => void): () => void {
  window.addEventListener(EVENT_SALON, onChange);
  return () => window.removeEventListener(EVENT_SALON, onChange);
}

/** Nul hors salon, et au rendu serveur. */
export function useSalon(): PlaceAuSalon | null {
  return useSyncExternalStore(abonnerAuSalon, () => salon, () => null);
}

/**
 * La pause, vue de l'écran de jeu.
 *
 * Deux faits qui voyagent en sens contraires entre le menu de pause (la
 * racine) et l'écran de jeu, qui n'ont pas d'autre ancêtre commun :
 *
 * - `setPauseOuverte` : le menu le déclare quand il s'ouvre ou se referme,
 *   et l'écran qui sait arrêter son chrono s'en sert ;
 * - `setChronoArretable` : l'écran le déclare quand sa question court et
 *   qu'il l'arrêtera — l'Entraînement seul —, et le menu le dit.
 */
const EVENT_PAUSE = "duel:pause-etat";
let pauseOuverte = false;
let chronoArretable = false;

export function setPauseOuverte(valeur: boolean): void {
  if (valeur === pauseOuverte) return;
  pauseOuverte = valeur;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT_PAUSE));
}

export function setChronoArretable(valeur: boolean): void {
  if (valeur === chronoArretable) return;
  chronoArretable = valeur;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT_PAUSE));
}

function abonnerALaPause(onChange: () => void): () => void {
  window.addEventListener(EVENT_PAUSE, onChange);
  return () => window.removeEventListener(EVENT_PAUSE, onChange);
}

/** Le menu de pause est-il ouvert ? Faux au rendu serveur. */
export function usePauseOuverte(): boolean {
  return useSyncExternalStore(abonnerALaPause, () => pauseOuverte, () => false);
}

/** L'écran en cours arrête-t-il son chrono quand on ouvre la pause ? */
export function useChronoArretable(): boolean {
  return useSyncExternalStore(abonnerALaPause, () => chronoArretable, () => false);
}
