"use client";

import { useEffect, useRef, useState } from "react";
import { amplitudeFor, useMasterVolume, useMusicVolume } from "@/lib/audio";
import { themeSuivant } from "@/lib/quiz/theme-suivant";

/**
 * Menu ambience for the pre-game screens (main menu, Jouer, each mode's
 * setup) — the same `menu[]` pool MusiqueDuDuel plays in a waiting room,
 * extracted so it can play on a screen that isn't tied to a game at all.
 *
 * Les thèmes sont des morceaux entiers : chacun joue jusqu'à sa fin, puis un
 * autre est tiré (`themeSuivant`). Un seul thème dans le dossier se rejoue.
 *
 * Mounted once, in app/(menu)/layout.tsx, which is what makes this persist
 * across navigation between those three screens instead of restarting: a
 * layout doesn't unmount when moving between routes that share it, so the
 * same <audio> element (and its playback position) survives. It only
 * actually stops once a game room is entered — those routes sit outside the
 * (menu) route group, so this component genuinely unmounts there and the
 * game's own music (MusiqueDuDuel) takes over.
 *
 * Sans interface : le curseur qu'il portait en haut de l'écran doublait
 * désormais le volume principal de la barre système et celui des Options.
 * Un lecteur, deux endroits pour le régler, aucun bouton au milieu du jeu.
 */
export function MenuMusic() {
  const [themes, setThemes] = useState<string[]>([]);
  const [menuTrack, setMenuTrack] = useState<string | null>(null);
  const level = useMusicVolume();
  const master = useMasterVolume();
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    fetch("/api/musique")
      .then((res) => (res.ok ? res.json() : { menu: [] }))
      .then((data: { menu?: string[] }) => {
        const menu = data.menu ?? [];
        setThemes(menu);
        setMenuTrack(themeSuivant(menu, null));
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
      loop={themes.length < 2}
      // Coupée, la piste ne se télécharge pas : `play()` la chargera si l'on
      // remonte le son. Ce n'est pas qu'une économie. Sous Firefox, une
      // source posée pendant qu'une navigation complète démarre — la réponse
      // de /api/musique tombe souvent là, juste à l'arrivée sur l'écran — reste
      // accrochée au chargement de la page SUIVANTE, et son `load` ne vient
      // plus. C'est ce qui faisait expirer les parcours sur `page.goto` (voir
      // e2e/parcours.ts, `aller`), et ce qui laisse tourner l'indicateur de
      // l'onglet chez qui joue.
      preload={amplitudeFor(level) > 0 ? undefined : "none"}
      onLoadedData={(e) => {
        e.currentTarget.volume = amplitudeFor(level);
      }}
      // La nouvelle source se lance par l'effet de lecture, qui suit `menuTrack`.
      onEnded={() => setMenuTrack((actuel) => themeSuivant(themes, actuel))}
    />
  );
}
