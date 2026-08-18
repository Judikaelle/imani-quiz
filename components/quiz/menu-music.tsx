"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Menu ambience for the three pre-game screens (main menu, Duel config,
 * Best of X config) — the same `menu[]` pool `duel-play.tsx` already uses
 * for its waiting room, extracted so it can loop on a screen that isn't
 * tied to an active duel session at all.
 *
 * Deliberately doesn't share state across screens: each mount fetches the
 * track list fresh and picks a new random one. No persistent player exists
 * anywhere else in the app either, so this matches the grain of the rest of
 * the codebase rather than introducing a new pattern for just this case.
 */

/**
 * Slider position → audio amplitude — same curve as duel-play.tsx, kept in
 * sync deliberately (duplicated rather than shared, since these two files
 * have no other reason to import from each other).
 */
const VOLUME_CURVE = 5 / 3;
const toAmplitude = (position: number) => position ** VOLUME_CURVE;

export function MenuMusic() {
  const [menuTrack, setMenuTrack] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  // Same key as duel-play.tsx's music slider — a volume choice made here
  // carries into actual gameplay, and vice versa.
  const [level, setLevel] = useState(() => {
    if (typeof window === "undefined") return 1;
    const stored = Number(localStorage.getItem("duel-music-volume-full"));
    return stored > 0 && stored <= 1 ? stored : 1;
  });
  const levelRef = useRef(level);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    fetch("/api/duel/tracks")
      .then((res) => (res.ok ? res.json() : { menu: [] }))
      .then((data: { menu?: string[] }) => {
        const menu = data.menu ?? [];
        setMenuTrack(menu.length ? menu[Math.floor(Math.random() * menu.length)] : null);
      });
  }, []);

  useEffect(() => {
    if (unlocked) return;
    const unlock = () => setUnlocked(true);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [unlocked]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = toAmplitude(levelRef.current);
    if (musicOn) el.play().catch(() => {});
    else el.pause();
  }, [musicOn, unlocked]);

  const changeLevel = (v: number) => {
    setLevel(v);
    levelRef.current = v;
    localStorage.setItem("duel-music-volume-full", String(v));
  };

  if (!menuTrack) return null;

  return (
    <div className="relative z-10 mx-auto flex max-w-2xl items-center justify-end gap-2 px-6 pt-6 text-muted-foreground">
      <audio
        ref={audioRef}
        src={menuTrack}
        loop
        onLoadedData={(e) => {
          e.currentTarget.volume = toAmplitude(levelRef.current);
        }}
      />
      <button
        type="button"
        onClick={() => setMusicOn((v) => !v)}
        title={musicOn ? "Mettre la musique en pause" : "Lancer la musique"}
        className="text-sm transition hover:opacity-70"
      >
        {musicOn ? "⏸ 🎵" : "▶ 🎵"}
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.02}
        value={level}
        onChange={(e) => changeLevel(Number(e.target.value))}
        title={`Musique : ${Math.round(level * 100)} %`}
        className="h-1 w-20 accent-foreground"
      />
    </div>
  );
}
