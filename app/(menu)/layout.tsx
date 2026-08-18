import type { ReactNode } from "react";
import { MenuMusic } from "@/components/quiz/menu-music";

// Shared by the three pre-game screens (/, /duel, /duel/match) — a route
// group rather than a folder under app/duel/ specifically so this layout
// wraps only those, not /duel/[id] or /duel/match/[id] (which have their
// own gameplay music in duel-play.tsx) or /duel/stats. Layouts persist
// across navigation between routes that share them, which is the whole
// point here: MenuMusic's <audio> element never unmounts while moving
// between these three screens, so playback continues instead of
// restarting — it only actually stops once a route outside this group
// (an active duel or match room) takes over.
export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <MenuMusic />
      {children}
    </>
  );
}
