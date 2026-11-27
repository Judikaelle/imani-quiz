"use client";

import { useEffect, useRef } from "react";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/**
 * Un dessin de Debug › Dessins, qui se joue seul quand il arrive à l'écran.
 *
 * Deux cents dessins sur une page, chacun ses milliers de points : seuls ceux
 * qu'on voit avancent. Son horloge ne tourne qu'à l'écran — on le quitte en
 * pleine révélation, on y revient, il reprend où il en était — et un clic le
 * rejoue depuis le premier point.
 *
 * Muet : six dessins à l'écran, ce seraient six sonneries à la fois. Le
 * bouton « Voir le dessin » de la fiche du Corpus garde les sons.
 *
 * Le moteur — tout le catalogue des dessins — ne se charge qu'au premier
 * dessin visible, comme dans le Corpus (components/debug/apercu-du-dessin.tsx).
 */
export function DessinQuiSeJoue({ nom }: { nom: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const rejouer = useRef<() => void>(() => {});

  useEffect(() => {
    const el = toile.current;
    if (!el) return;
    let dessinateur: { peindre: (T: number) => void; fermer: () => void } | null = null;
    let chargement: Promise<void> | null = null;
    let image = 0;
    let visible = false;
    let annule = false;
    /** Les secondes jouées : elles n'avancent qu'à l'écran. */
    let ecoule = 0;
    let depuis: number | null = null;
    const reduit = mouvementReduit();

    const boucle = (maintenant: number) => {
      if (!dessinateur || !visible) return;
      if (depuis !== null) ecoule += (maintenant - depuis) / 1000;
      depuis = maintenant;
      dessinateur.peindre(ecoule);
      image = requestAnimationFrame(boucle);
    };
    const lancer = () => {
      if (!dessinateur || !visible) return;
      cancelAnimationFrame(image);
      // Sous mouvement réduit, le dessin se pose d'un coup et ne bouge plus.
      if (reduit) return dessinateur.peindre(Number.MAX_SAFE_INTEGER);
      depuis = null;
      image = requestAnimationFrame(boucle);
    };
    rejouer.current = () => {
      ecoule = 0;
      lancer();
    };

    const observateur = new IntersectionObserver(
      ([entree]) => {
        visible = entree.isIntersecting;
        if (!visible) return cancelAnimationFrame(image);
        chargement ??= import("@/lib/dessins/toile").then(({ dessinateurDe }) => {
          if (annule) return;
          dessinateur = dessinateurDe(el, nom, null, !reduit);
        });
        void chargement.then(lancer);
      },
      // Un peu entré dans la fenêtre, pas seulement effleuré par son bord.
      { rootMargin: "-8% 0px" },
    );
    observateur.observe(el);

    return () => {
      annule = true;
      observateur.disconnect();
      cancelAnimationFrame(image);
      dessinateur?.fermer();
    };
  }, [nom]);

  return (
    <button
      type="button"
      onClick={() => rejouer.current()}
      className="block w-full shrink-0 cursor-pointer rounded-xl border-2 border-border bg-white p-0 sm:w-80"
      aria-label={`Rejouer le dessin « ${nom} »`}
      title="Rejouer"
    >
      <canvas ref={toile} data-dessin-qui-se-joue={nom} className="block w-full rounded-[10px]" style={{ aspectRatio: "3 / 2" }} />
    </button>
  );
}
