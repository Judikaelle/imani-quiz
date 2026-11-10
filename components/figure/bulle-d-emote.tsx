"use client";

import { estUnEmoji } from "@/lib/figure/emotes";

/**
 * La bulle d'une emote, au-dessus de la tête d'une figure : une bulle de
 * bande dessinée blanche, cernée d'encre, sa pointe vers la figure (styles :
 * `.emote-bulle`, globals.css).
 *
 * Un emoji seul y est montré en grand, une phrase en Modak. Le pop (2,6 s,
 * DUREE_DE_EMOTE_MS) est dans globals.css ; `key` sur le texte, chez le
 * parent, le rejoue pour chaque nouvelle emote.
 */
export function BulleDEmote({ emote }: { emote: string }) {
  return (
    <span className="emote-bulle" data-seul={estUnEmoji(emote) ? "" : undefined} aria-hidden="true">
      {emote}
    </span>
  );
}
