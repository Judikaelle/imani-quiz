"use client";

import { useState } from "react";
import { PeauDAutocollant } from "@/components/multi/reveal-pieces";
import { Pelable } from "@/components/stickers/pelable";
import { REGLAGE_ACTIF } from "@/lib/reveal/reglage";

/**
 * Debug › Outils : un vrai autocollant, décollable, hors de toute partie.
 *
 * Il vivait dans les pièces du reveal d'« Éprouver », retirées le
 * 4 décembre 2026 ; e2e/stickers.spec.ts tire dessus, ici. « Recoller » en
 * remet un neuf.
 */
export function AutocollantAEprouver() {
  const [prise, setPrise] = useState(0);
  const vinyle = REGLAGE_ACTIF.stickers.vinyle;
  const a = { titre: "Envers et contre tous", sous: "La seule bonne réponse", rarete: "holo" as const };
  return (
    <section>
      <h2 className="mb-1 text-xl font-black">Autocollant</h2>
      <p className="mb-3 text-xs text-muted-foreground">Le décoller à la souris, au doigt ou d&apos;un clic, comme en partie.</p>
      <div className="candy-card flex flex-wrap items-center gap-6 p-5">
        {/* Droit, sans inclinaison : les parcours visent ses coins, et une
            carte penchée laisse sa boîte déborder hors du vinyle. */}
        <Pelable key={prise} libelle={a.titre} dos={vinyle === "transparent" ? "envers" : "papier"} marge={4.8} data-bloc="stickers">
          <PeauDAutocollant a={a} />
        </Pelable>
        <button type="button" onClick={() => setPrise((p) => p + 1)} className="candy-btn px-4 py-2 text-sm" style={{ background: "var(--card)" }}>
          Recoller
        </button>
      </div>
    </section>
  );
}
