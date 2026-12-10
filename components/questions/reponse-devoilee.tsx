"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/** Combien de temps le dessin vit une fois posé, avant de s'arrêter. */
const VIE_APRES_MS = 8_000;

/**
 * La réponse d'une question publique, repliée tant qu'on n'a pas essayé.
 *
 * Un `<details>` et non un état React : la réponse est dans le HTML dès le
 * serveur — c'est elle que lisent les moteurs et les IA —, et s'ouvre sans
 * JavaScript. Le dessin, lui, ne part qu'à l'ouverture, et sans le son : on
 * n'est pas en partie.
 */
export function ReponseDevoilee({ resume, dessin, libelleDuDessin, children }: { resume: string; dessin: string; libelleDuDessin: string; children: ReactNode }) {
  const [ouverte, setOuverte] = useState(false);
  return (
    <details className="group" onToggle={(e) => setOuverte(e.currentTarget.open)}>
      <summary
        className="candy-btn w-fit cursor-pointer list-none px-8 py-4 text-xl group-open:mb-6 [&::-webkit-details-marker]:hidden"
        style={{ background: "var(--candy-magic)", borderColor: "var(--candy-magic)" }}
      >
        {resume}
      </summary>
      <div className="flex flex-col gap-5">
        {ouverte && <DessinDeLaReponse nom={dessin} libelle={libelleDuDessin} />}
        {children}
      </div>
    </details>
  );
}

function DessinDeLaReponse({ nom, libelle }: { nom: string; libelle: string }) {
  const toile = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = toile.current;
    if (!el) return;
    let image = 0;
    let fermer = () => {};
    let annule = false;
    void import("@/lib/dessins/toile").then(({ dessinateurDe }) => {
      if (annule) return;
      const dessinateur = dessinateurDe(el, nom, null, !mouvementReduit());
      fermer = dessinateur.fermer;
      const debut = performance.now();
      const peindre = (maintenant: number) => {
        dessinateur.peindre((maintenant - debut) / 1000);
        if (maintenant - debut < 4_500 + VIE_APRES_MS) image = requestAnimationFrame(peindre);
      };
      image = requestAnimationFrame(peindre);
    });
    return () => {
      annule = true;
      cancelAnimationFrame(image);
      fermer();
    };
  }, [nom]);

  return (
    <canvas
      ref={toile}
      role="img"
      aria-label={libelle}
      className="block rounded-xl border-2 border-border bg-white"
      style={{ width: "min(100%, 30rem)", aspectRatio: "3 / 2" }}
    />
  );
}
