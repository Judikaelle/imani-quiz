"use client";

import { amplitudeFor } from "@/lib/audio";
import type { Son } from "@/lib/dessins/planche";
import { readFxEnabled, readFxVolume } from "@/lib/settings";

/**
 * Le son des dessins : un par élément important, synthétisé, sans fichier.
 *
 * Porté de la maquette « Le mot de la fin dessiné » (21 octobre 2026). Une
 * goutte par élément, plus aiguë à chaque étape sur une gamme pentatonique —
 * les gouttes successives montent sans jamais sonner faux entre elles —, un
 * tic quand on compte, un carillon pour l'élément clé.
 *
 * Il suit les réglages des effets du jeu : coupé avec « Effets sonores »
 * (`duel-fx`), dosé par leur volume et par le volume principal.
 *
 * Un contexte audio pour tous les dessins, créé au premier son : la royale se
 * joue après des clics, et le navigateur l'accepte donc sans geste de plus.
 */

/** Plus d'un son toutes les 35 ms, sauf le carillon, et 206 os feraient un grésillement. */
export const ECART_ENTRE_DEUX_SONS_MS = 35;

/** Le niveau de la synthèse, avant les réglages du joueur : celui de la maquette. */
const NIVEAU = 0.55;

let audio: AudioContext | null = null;
let sortie: GainNode | null = null;
let bruit: AudioBuffer | null = null;

function eveiller(): AudioContext | null {
  try {
    if (!audio) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      audio = new Ctor();
      sortie = audio.createGain();
      sortie.connect(audio.destination);
      bruit = audio.createBuffer(1, Math.round(audio.sampleRate * 1.5), audio.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}

const GAMME = [0, 2, 4, 7, 9];
const note = (i: number) => 392 * 2 ** ((GAMME[i % 5] + 12 * (Math.floor(i / 5) % 3)) / 12);

function enveloppe(g: GainNode, t: number, attaque: number, chute: number, vol: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attaque + chute);
}

function oscillo(a: AudioContext, type: OscillatorType, f: number, t: number, duree: number) {
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.start(t);
  o.stop(t + duree + 0.05);
  return o;
}

function souffleDe(a: AudioContext, s: GainNode, t: number, duree: number, filtre: BiquadFilterType, f0: number, f1: number, vol: number) {
  if (!bruit) return;
  const src = a.createBufferSource();
  const fl = a.createBiquadFilter();
  const g = a.createGain();
  src.buffer = bruit;
  fl.type = filtre;
  fl.frequency.setValueAtTime(f0, t);
  fl.frequency.exponentialRampToValueAtTime(f1, t + duree);
  enveloppe(g, t, duree * 0.3, duree * 0.7, vol);
  src.connect(fl).connect(g).connect(s);
  src.start(t);
  src.stop(t + duree + 0.05);
}

const SONS: Record<Son, (a: AudioContext, s: GainNode, t: number, i: number) => void> = {
  // Un élément important : une goutte, plus aiguë à chaque étape.
  goutte(a, s, t, i) {
    const f = note(i);
    const o = oscillo(a, "sine", f * 1.5, t, 0.2);
    const g = a.createGain();
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    enveloppe(g, t, 0.006, 0.16, 0.2);
    o.connect(g).connect(s);
  },
  // On compte : un petit tic sec.
  tic(a, s, t, i) {
    const o = oscillo(a, "triangle", 1500 + (i % 30) * 35, t, 0.05);
    const g = a.createGain();
    enveloppe(g, t, 0.002, 0.035, 0.07);
    o.connect(g).connect(s);
  },
  // L'élément clé : un carillon.
  carillon(a, s, t) {
    for (const [f, vol] of [
      [1046.5, 0.16],
      [1568, 0.08],
      [2637, 0.03],
    ]) {
      const o = oscillo(a, "sine", f, t, 1.3);
      const g = a.createGain();
      enveloppe(g, t, 0.008, 1.2, vol);
      o.connect(g).connect(s);
    }
  },
  // Une masse qui apparaît : un souffle.
  souffle(a, s, t) {
    souffleDe(a, s, t, 0.5, "bandpass", 500, 2600, 0.12);
  },
  tonnerre(a, s, t) {
    souffleDe(a, s, t, 1.1, "lowpass", 420, 90, 0.4);
  },
  // Ce qui est faux : une note qui retombe.
  faux(a, s, t) {
    const o = oscillo(a, "triangle", 190, t, 0.3);
    const g = a.createGain();
    o.frequency.exponentialRampToValueAtTime(110, t + 0.25);
    enveloppe(g, t, 0.01, 0.25, 0.16);
    o.connect(g).connect(s);
  },
};

/**
 * De quoi sonner les éléments d'un dessin, ou rien quand les effets sont
 * coupés. Lu à l'ouverture, comme `useEffetsDuJeu` : les Options ne
 * s'atteignent pas sans quitter la partie.
 */
export function sonnerieDuDessin(): ((son: Son, i: number) => void) | null {
  if (!readFxEnabled()) return null;
  const niveau = readFxVolume();
  // Réveillé dès l'ouverture : la reprise d'un contexte suspendu prend un
  // instant, et le premier élément du dessin se serait tu.
  eveiller();
  let dernier = -Infinity;
  return (son, i) => {
    const maintenant = performance.now();
    if (son !== "carillon" && maintenant - dernier < ECART_ENTRE_DEUX_SONS_MS) return;
    dernier = maintenant;
    const a = eveiller();
    if (!a || !sortie || a.state !== "running") return;
    // Le volume principal se lit à chaque son : il se règle depuis la barre du jeu.
    sortie.gain.value = NIVEAU * amplitudeFor(niveau);
    try {
      SONS[son](a, sortie, a.currentTime + 0.01, i);
    } catch {
      /* un son perdu ne vaut pas une scène cassée */
    }
  };
}
