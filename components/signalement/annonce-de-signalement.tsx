"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { cleDAnnonce, DUREE_MS, type Geste, type Lieu } from "@/lib/signalements/annonce";
import { EVENEMENT_SIGNALEMENTS } from "@/components/signalement/use-mes-signalements";

/**
 * L'annonce qui passe en haut de l'écran quand un drapeau se lève.
 *
 * Montée une fois dans la mise en page, et non auprès du bouton : le bouton
 * vit et meurt avec sa question, et une annonce qui disparaît avec lui ne se
 * lirait pas. Elle écoute l'événement que le bouton envoie une fois le serveur
 * d'accord — un signalement refusé (plafond du jour, partie qui n'est pas la
 * sienne) n'annonce donc rien.
 *
 * `role="status"` et non `alert` : c'est une confirmation, pas une alerte. Un
 * lecteur d'écran la lira à la fin de ce qu'il est en train de dire, sans
 * couper la question.
 */
export function AnnonceDeSignalement() {
  const t = useT();
  const [annonce, setAnnonce] = useState<{ geste: Geste; ou: Lieu } | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const entendre = (e: Event) => {
      const detail = (e as CustomEvent<{ geste?: Geste; ou?: Lieu }>).detail;
      // Le même événement sert à relire la liste des signalements, et part
      // alors sans geste : il ne s'annonce pas.
      if (!detail?.geste) return;
      if (minuteur.current !== null) clearTimeout(minuteur.current);
      setAnnonce({ geste: detail.geste, ou: detail.ou ?? "partie" });
      minuteur.current = setTimeout(() => {
        setAnnonce(null);
        minuteur.current = null;
      }, DUREE_MS);
    };
    window.addEventListener(EVENEMENT_SIGNALEMENTS, entendre);
    return () => {
      window.removeEventListener(EVENEMENT_SIGNALEMENTS, entendre);
      if (minuteur.current !== null) clearTimeout(minuteur.current);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      // Toujours monté, pour que le lecteur d'écran annonce le changement :
      // un conteneur qui apparaît en même temps que son texte n'est pas lu.
      className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex justify-center px-4"
    >
      {annonce && (
        <p
          data-annonce-signalement=""
          className="ui-arrivee max-w-[min(32rem,92vw)] rounded-full border-[3px] px-4 py-2 text-center text-xs font-bold shadow-lg"
          style={{
            borderColor: "color-mix(in srgb, var(--candy-lose) 55%, var(--border))",
            background: "var(--card)",
            color: "var(--foreground)",
          }}
        >
          {t.signalement.annonces[cleDAnnonce(annonce.geste, annonce.ou)]}
        </p>
      )}
    </div>
  );
}
