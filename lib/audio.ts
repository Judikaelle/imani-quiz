"use client";

import { useSyncExternalStore } from "react";
import { MUSIC_VOLUME_EVENT, readMusicVolume, SETTINGS_DEFAULTS } from "@/lib/settings";

/**
 * Le volume principal, celui qui commande tout le reste.
 *
 * La musique et les bruitages gardaient chacun leur curseur, sans rien
 * au-dessus : baisser le son du jeu demandait deux gestes, et il n'existait
 * aucune façon de le couper d'un coup. Ce réglage-ci multiplie les deux
 * autres, qui deviennent un dosage relatif — leur place est dans les Options,
 * pas dans la barre de jeu.
 *
 * Un petit magasin plutôt qu'un contexte React : trois lecteurs audio vivant
 * dans trois composants sans ancêtre commun doivent réagir au même geste, et
 * useSyncExternalStore est fait pour ça — même motif que le plein écran.
 */
const KEY = "duel-master-volume";
const EVENT = "duel:master-volume";

/**
 * La courbe qui va de la position d'un curseur à une amplitude.
 *
 * `<audio>.volume` est une amplitude linéaire, mais l'oreille entend à peu
 * près logarithmiquement : à mi-course d'un curseur linéaire, la musique sonne
 * déjà presque aussi fort qu'en haut, et tout ce qui est utilisable se trouve
 * tassé dans le cinquième du bas. La sensation de volume est divisée par deux
 * tous les 10 dB environ — un rapport d'amplitude de ~0,32 — d'où la puissance
 * 5/3, qui met « deux fois moins fort » au milieu du curseur, là où on
 * l'attend.
 *
 * (Cette explication vivait dans components/quiz/duel-play.tsx, où elle ne
 * documentait plus rien depuis que la fonction est passée ici.)
 */
export const VOLUME_CURVE = 5 / 3;
export const toAmplitude = (position: number) => position ** VOLUME_CURVE;

let cache: number | null = null;

export function readMaster(): number {
  if (cache !== null) return cache;
  if (typeof window === "undefined") return 1;
  try {
    // L'absence se distingue du silence : `Number(null)` vaut 0, et prendre
    // cette valeur pour un choix rendait le jeu muet au premier lancement.
    const raw = window.localStorage.getItem(KEY);
    const v = raw === null || raw.trim() === "" ? Number.NaN : Number(raw);
    cache = Number.isFinite(v) && v >= 0 && v <= 1 ? v : 1;
  } catch {
    cache = 1;
  }
  return cache;
}

export function writeMaster(v: number): void {
  cache = Math.min(1, Math.max(0, v));
  try {
    window.localStorage.setItem(KEY, String(cache));
  } catch {
    /* stockage refusé : le réglage vaut pour cette session */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useMasterVolume(): number {
  return useSyncExternalStore(subscribe, readMaster, () => 1);
}

/**
 * L'amplitude finale d'une piste : son propre dosage, tempéré par le volume
 * principal. À utiliser partout où l'on pose un `.volume` ou un gain.
 */
export function amplitudeFor(level: number): number {
  return toAmplitude(level) * toAmplitude(readMaster());
}

/**
 * Le volume de musique tel que les Options viennent de le régler.
 *
 * Il vit dans lib/settings.ts avec les autres préférences ; c'est ici qu'on
 * s'y abonne, parce que seuls les lecteurs audio en ont besoin en direct.
 */
function subscribeMusic(onChange: () => void): () => void {
  window.addEventListener(MUSIC_VOLUME_EVENT, onChange);
  return () => window.removeEventListener(MUSIC_VOLUME_EVENT, onChange);
}

export function useMusicVolume(): number {
  return useSyncExternalStore(subscribeMusic, readMusicVolume, () => SETTINGS_DEFAULTS.musicVolume);
}
