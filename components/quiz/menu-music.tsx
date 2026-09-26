"use client";

import { useEffect, useRef, useState } from "react";
import { amplitudeFor, useMasterVolume, useMusicVolume } from "@/lib/audio";

/**
 * Menu ambience for the three pre-game screens (main menu, Duel config,
 * Best of X config) — the same `menu[]` pool `duel-play.tsx` already uses
 * for its waiting room, extracted so it can loop on a screen that isn't
 * tied to an active duel session at all.
 *
 * Mounted once, in app/(menu)/layout.tsx, which is what makes this persist
 * across navigation between those three screens instead of restarting: a
 * layout doesn't unmount when moving between routes that share it, so the
 * same <audio> element (and its playback position) survives. It only
 * actually stops once a duel/match room is entered — those routes sit
 * outside the (menu) route group, so this component genuinely unmounts
 * there and duel-play.tsx's own gameplay music takes over.
 *
 * Sans interface : le curseur qu'il portait en haut de l'écran doublait
 * désormais le volume principal de la barre système et celui des Options.
 * Un lecteur, deux endroits pour le régler, aucun bouton au milieu du jeu.
 */
export function MenuMusic() {
  const [menuTrack, setMenuTrack] = useState<string | null>(null);
  const level = useMusicVolume();
  const master = useMasterVolume();
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    fetch("/api/duel/tracks")
      .then((res) => (res.ok ? res.json() : { menu: [] }))
      .then((data: { menu?: string[] }) => {
        const menu = data.menu ?? [];
        setMenuTrack(menu.length ? menu[Math.floor(Math.random() * menu.length)] : null);
      })
      .catch(() => {
        // Pas de musique : le jeu se joue très bien sans. Et surtout, la
        // requête est encore en vol quand on quitte l'écran — ce composant
        // vit dans la mise en page du menu, donc à chaque connexion. Sans ce
        // filet, Firefox rejetait, le rapporteur d'erreurs envoyait, et la
        // table des erreurs accumulait quatre-vingt-sept « NetworkError » à
        // pile vide qui masquaient les vraies pannes.
      });
  }, []);

  // Tried the moment the track is ready, not gated behind a click on this
  // screen — the gesture that submitted the login form is usually still
  // fresh enough for the browser to honor it here, since arriving at "/"
  // is a client-side transition from that same submit, not a fresh page
  // load. The listener below is only a fallback for when it isn't.
  //
  // `master` est dans les dépendances pour que le réglage s'entende sur la
  // piste déjà lancée : sans ça, le curseur bougeait sans rien changer.
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = amplitudeFor(level);
    if (el.volume > 0) el.play().catch(() => {});
  }, [menuTrack, level, master]);

  useEffect(() => {
    const retry = () => {
      const el = audioRef.current;
      if (el && el.volume > 0) el.play().catch(() => {});
    };
    window.addEventListener("pointerdown", retry, { once: true });
    window.addEventListener("keydown", retry, { once: true });
    return () => {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    };
  }, [menuTrack]);

  if (!menuTrack) return null;

  return (
    <audio
      ref={audioRef}
      src={menuTrack}
      loop
      onLoadedData={(e) => {
        e.currentTarget.volume = amplitudeFor(level);
      }}
    />
  );
}
