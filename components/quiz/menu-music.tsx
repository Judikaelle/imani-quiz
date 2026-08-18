"use client";

import { useEffect, useId, useRef, useState } from "react";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";

/** Step a gamepad's left/right nudges the volume by — see the data-adjust-id wiring below. */
const VOLUME_STEP = 0.1;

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
 */

/**
 * Slider position → audio amplitude — same curve as duel-play.tsx, kept in
 * sync deliberately (duplicated rather than shared, since these two files
 * have no other reason to import from each other).
 */
const VOLUME_CURVE = 5 / 3;
const toAmplitude = (position: number) => position ** VOLUME_CURVE;

export function MenuMusic() {
  const adjustId = useId();
  const [menuTrack, setMenuTrack] = useState<string | null>(null);
  const [musicOn, setMusicOn] = useState(true);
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

  // Tried the moment the track is ready, not gated behind a click on this
  // screen — the gesture that submitted the login form is usually still
  // fresh enough for the browser to honor it here, since arriving at "/"
  // is a client-side transition from that same submit, not a fresh page
  // load. The listener below is only a fallback for when it isn't.
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = toAmplitude(levelRef.current);
    if (musicOn) el.play().catch(() => {});
    else el.pause();
  }, [musicOn, menuTrack]);

  // The play/pause effect above only re-applies .volume when musicOn or the
  // track itself changes — without this, dragging the slider updated the
  // level state (and the ref) but never touched the already-playing
  // element, so it looked interactive but didn't actually change anything
  // you could hear.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = toAmplitude(level);
  }, [level]);

  useEffect(() => {
    const retry = () => {
      const el = audioRef.current;
      if (el && musicOn) el.play().catch(() => {});
    };
    window.addEventListener("pointerdown", retry, { once: true });
    window.addEventListener("keydown", retry, { once: true });
    return () => {
      window.removeEventListener("pointerdown", retry);
      window.removeEventListener("keydown", retry);
    };
  }, [musicOn]);

  const changeLevel = (v: number) => {
    setLevel(v);
    levelRef.current = v;
    localStorage.setItem("duel-music-volume-full", String(v));
  };

  useEffect(
    () => registerAdjustable(adjustId, (delta) => changeLevel(Math.min(1, Math.max(0, level + delta * VOLUME_STEP)))),
    [adjustId, level],
  );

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
        data-adjust-id={adjustId}
        className="h-1 w-20 accent-foreground"
      />
    </div>
  );
}
