"use client";

/**
 * La jauge du mode : combien entrent dans cette question, et ce qu'il me reste.
 *
 * Remplace le « /M » du compteur de questions, qui ne veut rien dire ici. Le
 * nombre en lice est celui de la question AFFICHÉE — voir `tableDeRoyale`. La
 * trappe la porte aussi, à la même place, avec ses comptes d'avant puis
 * d'après le tour.
 */
export function JaugeDeRoyale({ enLice, mesVies }: { enLice: number; mesVies: number }) {
  return (
    <span className="flex items-center gap-3 text-xs font-black">
      <span data-en-lice={enLice}>
        {enLice} en lice
      </span>
      <span
        aria-label={`Il te reste ${mesVies} vie${mesVies > 1 ? "s" : ""}`}
        data-mes-vies={mesVies}
        style={{ color: mesVies > 0 ? "var(--candy-lose)" : "var(--muted-foreground)" }}
      >
        {mesVies > 0 ? "♥".repeat(mesVies) : "spectacle"}
      </span>
    </span>
  );
}
