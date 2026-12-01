"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { AtelierDeFigure } from "@/components/figure/atelier";
import { FigureDuJoueur } from "@/components/figure/figure";
import { garderMaFigure, relireMaFigure, useMaFigure } from "@/components/figure/ma-figure";
import { playerName } from "@/lib/duel/display";
import { encoderFigure, figureDe } from "@/lib/figure/figure";

/**
 * Ma figure dans la barre système, en haut à droite : elle dit « c'est toi »
 * sur chaque écran, et ouvre l'atelier — l'emplacement A de la maquette, que
 * Pierre a retenu avec le salon le 11 octobre 2026.
 *
 * Absente pendant une partie et dans un salon : `visible` le dit. Le salon a
 * son propre bouton, qui écrit aussi la figure de la partie en cours ; celui-
 * ci n'écrit que celle du compte.
 */
export function BoutonDeFigure({ className, visible }: { className: string; visible: boolean }) {
  const t = useT().collection.atelier;
  const pathname = usePathname();
  const ma = useMaFigure();
  const [ouvert, setOuvert] = useState(false);

  // Entrer sur l'écran de connexion, ou en sortir : la personne a peut-être
  // changé, sa figure se relit.
  const avant = useRef(pathname);
  useEffect(() => {
    if (avant.current.startsWith("/login") !== pathname.startsWith("/login")) relireMaFigure();
    avant.current = pathname;
  }, [pathname]);

  if (!ma || !visible) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className={className}
        title={t.titre}
        aria-label={t.ouvrir}
        data-bouton-figure=""
      >
        {/* Vivante, comme partout ailleurs : une figure figée dans le coin avait
            l'air d'une icône, pas de quelqu'un (Pierre, 28 octobre 2026). */}
        <FigureDuJoueur avatar={ma.figure} joueur={ma.joueur} className="size-7" vivante />
      </button>
      {ouvert && (
        <AtelierDeFigure
          depart={figureDe(ma.figure, ma.joueur)}
          nom={playerName(ma.joueur)}
          onGarder={(f) => garderMaFigure(encoderFigure(f))}
          onFermer={() => setOuvert(false)}
        />
      )}
    </>
  );
}
