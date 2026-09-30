"use client";

import { useLayoutEffect, useRef } from "react";
import { alignerLeDecor } from "@/components/ui/attente";
import { DECORS } from "@/lib/apparence";

/**
 * Le décor du duel : formes gonflées, friandises et jouets en fond, le joker
 * emblème de la maison. Tout est fixe, derrière, et sans prise au clic —
 * rien ici ne doit décaler la mise en page ni intercepter un geste. Sous
 * prefers-reduced-motion, les animations s'arrêtent (feuille de style) et
 * les formes restent — c'est le mouvement qui gêne, pas la couleur.
 *
 * Les figures du fond et l'emblème suivent le décor choisi dans Options, et
 * les taches les couleurs du fond et de la touche : tout passe par les
 * attributs que lib/apparence.ts pose sur <html>, rien n'est à surveiller ici.
 *
 * UN SEUL DÉCOR POUR TOUTE LA VISITE, même monté par chaque écran. Le menu a le
 * sien dans son gabarit, chaque salle le sien, le chargement de la route aussi :
 * d'une route à l'autre, un nouveau décor remplaçait l'ancien et ses taches
 * repartaient de leur place de départ — elles sautaient. Chaque décor se cale
 * sur l'horloge du premier (`alignerLeDecor`, components/ui/attente.ts), et le
 * relais ne se voit plus.
 */
const BLOBS = [
  { size: "34rem", color: "var(--candy-p2)", top: "-12rem", right: "-10rem", delay: "0s" },
  { size: "22rem", color: "var(--candy-p1)", bottom: "-8rem", left: "-7rem", delay: "-7s" },
  { size: "14rem", color: "var(--candy-gold)", top: "38%", left: "46%", delay: "-13s" },
  { size: "18rem", color: "var(--candy-magic)", bottom: "22%", right: "12%", delay: "-4s" },
];

/**
 * Les couloirs du semis : où chaque figure monte, à quelle taille et à quel
 * rythme. Le décor choisi (lib/apparence.ts) n'apporte que les figures —
 * friandises, savoirs, espace… — et prend ces huit places dans l'ordre.
 */
const COULOIRS = [
  { left: "8%", size: "2.4rem", delay: "0s", duration: "31s" },
  { left: "24%", size: "2rem", delay: "-9s", duration: "26s" },
  { left: "41%", size: "2.6rem", delay: "-17s", duration: "34s" },
  { left: "58%", size: "2.2rem", delay: "-5s", duration: "29s" },
  { left: "74%", size: "2rem", delay: "-21s", duration: "37s" },
  { left: "89%", size: "1.8rem", delay: "-13s", duration: "24s" },
  { left: "16%", size: "2.2rem", delay: "-12s", duration: "33s" },
  { left: "82%", size: "1.9rem", delay: "-3s", duration: "28s" },
];

export function DuelStage() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) alignerLeDecor(ref.current);
  }, []);
  return (
    <div ref={ref} className="candy-stage" aria-hidden="true">
      {BLOBS.map((b) => (
        <span
          key={`${b.top ?? b.bottom}-${b.left ?? b.right}`}
          className="candy-blob"
          style={{
            width: b.size,
            height: b.size,
            background: b.color,
            top: b.top,
            bottom: b.bottom,
            left: b.left,
            right: b.right,
            animationDelay: b.delay,
          }}
        />
      ))}

      {/* Tous les décors sont rendus ; la feuille d'apparence n'en montre
          qu'un, celui posé sur <html> avant la première image. Choisir ici,
          au rendu, demanderait de lire le stockage — que le serveur ne voit
          pas — et ferait basculer le décor après l'hydratation. */}
      {DECORS.map((d) => (
        <span key={d.id} data-decor-jeu={d.id}>
          {d.semis.map((emoji, i) => {
            const c = COULOIRS[i % COULOIRS.length];
            return (
              <span
                key={`${emoji}-${c.left}`}
                className="candy-sprinkle"
                style={{ left: c.left, bottom: "-8rem", fontSize: c.size, animationDelay: c.delay, animationDuration: c.duration }}
              >
                {emoji}
              </span>
            );
          })}

          {/* L'emblème, posé en grand sur le flanc gauche. */}
          {d.embleme && (
            <span className="candy-mark" style={{ left: "-4rem", top: "22%", fontSize: "20rem" }}>
              {d.embleme}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
