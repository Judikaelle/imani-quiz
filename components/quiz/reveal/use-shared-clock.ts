"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Turns the server's elapsed-time reading into a running clock, interpolating
 * between polls.
 *
 * The server sends a duration, not a timestamp, so the two machines' clocks
 * never have to agree — each anchors it to its own `Date.now()` on arrival
 * and counts on from there.
 */
export function useSharedClock(serverElapsedMs: number | null, revealIndex: number): number {
  const [progress, setProgress] = useState(() => ({ index: revealIndex, elapsed: serverElapsedMs ?? 0 }));
  const anchor = useRef({ server: 0, local: 0, index: -1 });

  // Re-anchor on a new question, and whenever the server's reading drifts
  // from ours by more than a beat — which is how a skip, done by backdating
  // the shared start, reaches this client.
  useEffect(() => {
    if (serverElapsedMs === null) return;
    const projected = anchor.current.server + (Date.now() - anchor.current.local);
    if (anchor.current.index !== revealIndex || Math.abs(projected - serverElapsedMs) > 700) {
      anchor.current = { server: serverElapsedMs, local: Date.now(), index: revealIndex };
    }
  }, [serverElapsedMs, revealIndex]);

  useEffect(() => {
    const id = setInterval(() => {
      if (anchor.current.index < 0) return;
      setProgress({ index: anchor.current.index, elapsed: anchor.current.server + (Date.now() - anchor.current.local) });
    }, 60);
    return () => clearInterval(id);
  }, []);

  return progress.index === revealIndex ? progress.elapsed : 0;
}
