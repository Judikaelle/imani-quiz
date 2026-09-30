"use client";

import { useLayoutEffect, useRef } from "react";
import { rejoindreLAttente } from "@/components/ui/attente";

/**
 * L'attente, dans la typographie du jeu.
 *
 * Le fond n'est pas remplacé : DuelStage vit dans le gabarit, ses blobs et ses
 * marques restent en place, et seul le mot se pose par-dessus. Une attente ne
 * devrait pas ressembler à un changement d'écran.
 *
 * Chaque lettre tombe puis prend son tour dans une ondulation continue — ce
 * qui distingue « ça charge » de « c'est figé ». Et le tout n'apparaît qu'au
 * bout d'un quart de seconde (voir .duel-load) : un chargement court ne
 * produit alors rien du tout, plutôt qu'un éclair aussitôt disparu.
 *
 * UNE SEULE ATTENTE, MÊME SUR DEUX ÉCRANS. Le chargement de la route cède la
 * place à celui de la page, qui attend encore sa première réponse : le mot
 * repartait de zéro à mi-chemin. Chaque écran d'attente se cale maintenant sur
 * l'attente en cours (`rejoindreLAttente`, components/ui/attente.ts), et le
 * suivant reprend lettre pour lettre où le précédent en était. La fin, elle,
 * passe sous le voile de `useFinDeChargement`.
 */
export function LoadingScreen({ label = "Chargement", hint }: { label?: string; hint?: string }) {
  const letters = [...label];
  const ref = useRef<HTMLDivElement>(null);
  // Avant la première image : calé après, le mot sauterait d'une frame.
  useLayoutEffect(() => (ref.current ? rejoindreLAttente(ref.current) : undefined), []);

  return (
    <div ref={ref} data-chargement="" className="duel-load relative z-10 flex min-h-[60vh] flex-col items-center justify-center gap-5 px-6">
      {/* aria-label sur le mot entier : lettre par lettre, un lecteur d'écran
          épellerait. */}
      <p className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }} aria-label={label}>
        {letters.map((letter, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: une lettre n'a d'identité que son rang
            key={i}
            className="duel-load-letter"
            aria-hidden="true"
            // Deux délais, un par animation : la chute décalée, puis
            // l'ondulation qui démarre une fois la lettre posée.
            style={{ animationDelay: `${i * 70}ms, ${700 + i * 70}ms` }}
          >
            {letter === " " ? " " : letter}
          </span>
        ))}
      </p>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}
