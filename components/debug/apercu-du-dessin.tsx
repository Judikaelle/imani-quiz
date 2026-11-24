"use client";

import { useEffect, useRef, useState } from "react";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/** Combien de temps il vit une fois posé, avant que l'aperçu s'arrête : le temps de le regarder. */
const VIE_APRES_MS = 8_000;

/**
 * Le dessin d'une question, rejoué dans Debug › Corpus avec le moteur de la
 * Battle Royale : révélation point par point, sons, puis sa vie une fois
 * posé.
 *
 * Sans lui, un dessin ne se voyait qu'en tombant sur sa question en pleine
 * partie — 69 questions du corpus sur des milliers, la 0.87.0 est partie sans
 * qu'on en ait vu une seule. Il ne démarre qu'au clic : vingt questions par
 * page, chacune son dessin et ses sons, n'ont rien à faire tant qu'on ne les
 * regarde pas. Les sons suivent les réglages du jeu.
 *
 * Le moteur — tout le catalogue des dessins — ne se charge qu'à ce
 * clic : la page debug n'a pas à le porter, et son parcours Firefox est déjà
 * celui qui gèle le premier sous charge.
 */
export function ApercuDuDessin({ nom }: { nom: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const [tour, setTour] = useState(0);

  useEffect(() => {
    const el = toile.current;
    if (!tour || !el) return;
    let image = 0;
    let fermer = () => {};
    let annule = false;
    void Promise.all([import("@/lib/dessins/toile"), import("@/lib/dessins/sons")]).then(([{ dessinateurDe }, { sonnerieDuDessin }]) => {
      if (annule) return;
      const reduit = mouvementReduit();
      const dessinateur = dessinateurDe(el, nom, reduit ? null : sonnerieDuDessin(), !reduit);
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
  }, [nom, tour]);

  return (
    <div className="flex flex-col items-start gap-2" data-apercu-dessin={nom}>
      <button
        type="button"
        onClick={() => setTour((t) => t + 1)}
        className="candy-btn px-4 py-2 text-xs"
        style={{ background: "var(--card)", borderColor: "var(--candy-magic)" }}
      >
        {tour ? "Rejouer le dessin" : "Voir le dessin"} · {nom}
      </button>
      {tour > 0 && (
        <canvas
          ref={toile}
          className="block rounded-xl border-2 border-border bg-white"
          style={{ width: "min(100%, 24rem)", aspectRatio: "3 / 2" }}
        />
      )}
    </div>
  );
}
