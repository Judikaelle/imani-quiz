"use client";

import { useEffect, useId, useRef, useState } from "react";
import { DRAPEAUX } from "@/components/i18n/drapeaux";
import { useChoisirLaLangue } from "@/components/i18n/choix-de-la-langue";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { LANGUES, NOMS_DES_LANGUES } from "@/lib/i18n/langues";

/**
 * Le drapeau de la langue courante, dans la barre du haut ; un clic ouvre un
 * petit menu qui liste chaque langue par son drapeau et son nom, écrit dans la
 * sienne. Échap, un clic à côté ou B à la manette le referment.
 *
 * Habillé comme ses voisins (volume, plein écran) : c'est la barre qui fournit
 * les classes du bouton.
 */
export function MenuDesLangues({ className }: { className: string }) {
  const t = useT();
  const langue = useLangue();
  const choisir = useChoisirLaLangue();
  const [ouvert, setOuvert] = useState(false);
  const racine = useRef<HTMLDivElement>(null);
  const idMenu = useId();
  const Drapeau = DRAPEAUX[langue];
  const nom = t.barre.langue(NOMS_DES_LANGUES[langue]);

  useEffect(() => {
    if (!ouvert) return;
    const fermer = () => setOuvert(false);
    const auClavier = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Que la pause, qui écoute aussi Échap, ne s'ouvre pas par-dessus.
      e.preventDefault();
      fermer();
    };
    const aCote = (e: PointerEvent) => {
      if (racine.current && !racine.current.contains(e.target as Node)) fermer();
    };
    window.addEventListener("keydown", auClavier);
    window.addEventListener("pointerdown", aCote);
    window.addEventListener("duel:fermer", fermer);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("pointerdown", aCote);
      window.removeEventListener("duel:fermer", fermer);
    };
  }, [ouvert]);

  return (
    <div ref={racine} className="relative">
      <button
        type="button"
        onClick={() => setOuvert((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={ouvert}
        aria-controls={ouvert ? idMenu : undefined}
        className={className}
        title={nom}
        aria-label={nom}
      >
        <Drapeau className="h-4 w-6 rounded-[3px] border border-black/25" />
      </button>
      {ouvert && (
        <div
          id={idMenu}
          role="menu"
          aria-label={t.langue.titre}
          className="absolute right-0 top-full z-10 mt-2 flex min-w-40 flex-col gap-1 rounded-xl border-[3px] border-border bg-card p-1.5"
        >
          {LANGUES.map((l) => {
            const D = DRAPEAUX[l];
            return (
              <button
                key={l}
                type="button"
                role="menuitemradio"
                aria-checked={langue === l}
                lang={l}
                onClick={() => {
                  setOuvert(false);
                  if (l !== langue) choisir(l);
                }}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold transition-colors hover:bg-foreground/10"
                style={langue === l ? { color: "var(--candy-gold)" } : undefined}
              >
                <D className="h-4 w-6 shrink-0 rounded-[3px] border border-black/25" />
                {NOMS_DES_LANGUES[l]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
