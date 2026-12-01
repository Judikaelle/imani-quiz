"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { estUnEmoji } from "@/lib/figure/emotes";
import type { Dictionnaire } from "@/lib/i18n/fr";

/** La base garde la phrase en français : elle se lit dans la langue de qui regarde. Un emoji reste tel quel. */
export const texteDEmote = (emotes: Dictionnaire["collection"]["emotes"], emote: string) =>
  (emotes.texte as Record<string, string | undefined>)[emote] ?? emote;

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
  const texte = texteDEmote(useT().collection.emotes, emote);
  return (
    <span className="emote-bulle" data-seul={estUnEmoji(emote) ? "" : undefined} aria-hidden="true">
      {texte}
    </span>
  );
}
