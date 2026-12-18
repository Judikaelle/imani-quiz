"use client";

import { useCallback, useEffect, useRef } from "react";
import { readFxEnabled, readFxVolume, SETTINGS_DEFAULTS } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * Banque de sons du duel, construite depuis les WAV de bibliothèque par
 * scripts/build-duel-fx.sh.
 *
 * Les noms désignent un événement du duel et non un bruit : changer
 * l'échantillon joué sur « commit » ne doit pas toucher au composant qui le
 * déclenche.
 */
export const DUEL_SOUNDS = [
  // Quatre timbres pour les quatre propositions : parcourir les réponses joue
  // une gamme au lieu de répéter le même clic.
  "pick",
  "pick2",
  "pick3",
  "pick4",
  "commit", // la certitude est déclarée, ce qui verrouille la réponse
  "next", // la question tourne
  "tick", // le chrono entre dans son dernier quart
  "right", // la réponse était bonne
  "wrong", // elle ne l'était pas
  "coin", // les points tombent sur le tableau
  "rollup", // les scores se posent en fin de question
  "stinger", // un sticker-titre claque
  "waiting", // réponse verrouillée, l'autre réfléchit encore
  "count3", // le décompte de départ
  "count2",
  "count1",
  "boing", // une carte de certitude atterrit
  "fail", // quelqu'un s'est avancé et s'est planté
  "sparkle", // une série se poursuit
  "cheer", // la tête change
  "option", // survol d'un niveau de certitude
  "tear", // un sticker qu'on décolle
  "win", // victoire
] as const;

export type DuelSound = (typeof DUEL_SOUNDS)[number];

// La courbe perceptuelle et le volume principal viennent de lib/audio.ts :
// trois lecteurs qui la redéfinissaient chacun de leur côté finissaient par
// diverger, et rien ne les commandait ensemble.
import { amplitudeFor } from "@/lib/audio";
import { duckFor } from "@/lib/duck";

/**
 * Joue les effets ponctuels, via l'API Web Audio.
 *
 * Le premier essai passait par des éléments <audio> clonés à chaque lecture.
 * Cloner un élément média est un terrain glissant — le clone hérite des
 * attributs mais pas de l'état de chargement, et selon le navigateur la
 * lecture ne démarre jamais. Ici chaque son est décodé une fois en mémoire,
 * puis joué par une source jetable : démarrage immédiat, superpositions
 * gratuites, et plus rien qui dépende du DOM. C'est ce qu'il faut de toute
 * façon pour un jeu — les points tombent pendant qu'un sticker atterrit.
 *
 * Le contexte est créé suspendu (les navigateurs l'exigent tant qu'aucun geste
 * n'a eu lieu) et réveillé à la première lecture. Le duel n'étant que des
 * clics, cela arrive dès la première réponse.
 */
/**
 * Les effets sonores du jeu, réglés comme le joueur les a réglés.
 *
 * La porte unique vers `useDuelSounds` : la salle de Playoffs l'appelait en
 * dur — `useDuelSounds(true, 0.75)` — et était le seul écran à ignorer
 * « Effets sonores ». Un joueur qui les avait coupés entendait quand même le
 * sticker entre deux manches et le verdict du match.
 *
 * SUIVI EN DIRECT, ET NON LU AU MONTAGE. Le commentaire d'ici disait que
 * l'écran Options n'était pas atteignable sans quitter une partie : c'est faux
 * depuis qu'il s'ouvre par-dessus (la roue crantée de la barre système, la
 * pause). Couper « Bruitages » en pleine partie affichait « coupé » pendant
 * que les clics, le décompte et le verdict sonnaient toujours — jusqu'à la
 * partie suivante (audit du 20 novembre 2026). Les deux réglages se lisent
 * donc par abonnement, comme le volume de la musique.
 */
export function useEffetsDuJeu() {
  const actifs = useReglage(readFxEnabled, SETTINGS_DEFAULTS.fxEnabled);
  const niveau = useReglage(readFxVolume, SETTINGS_DEFAULTS.fxVolume);
  return useDuelSounds(actifs, niveau);
}

export function useDuelSounds(enabled: boolean, level: number) {
  const ctxRef = useRef<AudioContext | null>(null);
  const buffers = useRef<Map<DuelSound, AudioBuffer>>(new Map());
  const settings = useRef({ enabled, level });

  useEffect(() => {
    settings.current = { enabled, level };
  }, [enabled, level]);

  useEffect(() => {
    // Safari n'expose toujours l'API que sous son préfixe.
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    const ctx = new Ctor();
    ctxRef.current = ctx;
    const bank = buffers.current;
    let cancelled = false;

    for (const name of DUEL_SOUNDS) {
      fetch(`/audio/duel-fx/${name}.webm`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((raw) => ctx.decodeAudioData(raw))
        .then((buffer) => {
          if (!cancelled) bank.set(name, buffer);
        })
        .catch(() => {
          /* un son manquant ne doit pas empêcher de jouer */
        });
    }

    return () => {
      cancelled = true;
      bank.clear();
      ctxRef.current = null;
      void ctx.close();
    };
  }, []);

  return useCallback((name: DuelSound, gain = 1) => {
    const { enabled: on, level: lvl } = settings.current;
    const ctx = ctxRef.current;
    const buffer = buffers.current.get(name);
    if (!on || !ctx || !buffer) return;

    if (ctx.state === "suspended") void ctx.resume();

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const volume = ctx.createGain();
    volume.gain.value = Math.min(1, amplitudeFor(lvl) * gain);
    source.connect(volume).connect(ctx.destination);
    source.start();
    // La musique s'efface le temps du son (voir lib/duck.ts).
    duckFor(name, buffer.duration, volume.gain.value);
  }, []);
}
