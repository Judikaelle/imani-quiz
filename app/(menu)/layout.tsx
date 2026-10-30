import type { ReactNode } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { MenuMusic } from "@/components/quiz/menu-music";
import { RangeLaPlanche } from "@/components/stickers/range-la-planche";

// Shared by the pre-game screens (/, /jouer, each mode's setup screen…) — a
// route group specifically so this layout wraps only those, not the game
// rooms (/multi/[id], /royale/[id]…), which have their own gameplay music
// (MusiqueDuDuel). Layouts persist across navigation between routes that
// share them, which is the whole point here: MenuMusic's <audio> element
// never unmounts while moving between these screens, so playback continues
// instead of restarting — it only actually stops once a route outside this
// group (an active game room) takes over.
//
// DuelStage lives here for the same reason, since the page-transition pass:
// each page now wraps its own content in <ViewTransition>, and the
// background decor needs to sit outside that wrapper (in the persistent
// layout, not the page) or it would flicker/replay its drift animations on
// every navigation between these screens instead of just sitting there.
//
// RangeLaPlanche too: mounting this layout means a game was left, and the
// stickers it left on the root-level planche must not cover the menu.
export default function MenuLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DuelStage />
      <MenuMusic />
      <RangeLaPlanche />
      {children}
    </>
  );
}
