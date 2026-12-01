"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";

/**
 * La jauge du mode : combien entrent dans cette question, et ce qu'il me reste.
 *
 * Remplace le « /M » du compteur de questions, qui ne veut rien dire ici. Le
 * nombre en lice est celui de la question AFFICHÉE — voir `tableDeRoyale`. La
 * trappe la porte aussi, à la même place, avec ses comptes d'avant puis
 * d'après le tour.
 */
export function JaugeDeRoyale({ enLice, mesVies, texte }: { enLice: number; mesVies: number; texte?: string }) {
  const t = useT().royale.jauge;
  return (
    <span className="flex items-center gap-3 text-xs font-black">
      {/* La trappe y écrit, au vert, qui reste debout et qui sort. */}
      <span data-en-lice={enLice} data-entete-de-trappe={texte ? "" : undefined}>
        {texte ?? t.enLice(enLice)}
      </span>
      <span
        aria-label={t.ilTeReste(mesVies)}
        data-mes-vies={mesVies}
        style={{ color: mesVies > 0 ? "var(--candy-lose-texte)" : "var(--muted-foreground)" }}
      >
        {mesVies > 0 ? "♥".repeat(mesVies) : t.spectacle}
      </span>
    </span>
  );
}
