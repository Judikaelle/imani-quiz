"use client";

import { useEffect, useRef, useState } from "react";
import { avanceeDeFrappe } from "@/lib/duel/lecture";

/**
 * L'énoncé qui s'écrit, avec sa tête de lecture.
 *
 * Le même composant en partie et au projecteur : la question se révèle de la
 * même façon des deux côtés, ce qui était la demande, et il n'y a qu'un
 * endroit où régler le rythme.
 *
 * Deux choses le rendent fluide, là où la version précédente sautait.
 *
 * D'abord l'horloge. `depuisMs` vient du serveur et n'est rafraîchi que
 * quelques fois par seconde ; le composant l'ancre à son arrivée et poursuit
 * en propre à chaque image. Il ne dérive pas pour autant : chaque nouvelle
 * valeur venue du serveur redevient la référence.
 *
 * Ensuite la lettre en cours. Elle ne surgit pas : elle se pose en un fondu
 * court, et c'est ce fondu — quelques dizaines de millisecondes — qui fait la
 * différence entre une saccade et une frappe.
 */
export function MachineAEcrire({
  texte,
  depuisMs,
  fenetreMs,
  debutMs,
  className,
}: {
  texte: string;
  /** Temps écoulé depuis que l'énoncé a commencé à s'écrire, tel que le serveur le compte. */
  depuisMs: number;
  fenetreMs?: number;
  debutMs?: number;
  className?: string;
}) {
  // L'ancre : la dernière valeur reçue, et l'instant local où elle est
  // arrivée. La boucle d'images extrapole à partir de là.
  const ancre = useRef({ valeur: depuisMs, a: 0 });
  const [local, setLocal] = useState(depuisMs);

  // On repose l'ancre, sans toucher à l'état : la boucle d'images la lira au
  // rendu suivant, seize millisecondes plus tard.
  useEffect(() => {
    ancre.current = { valeur: depuisMs, a: performance.now() };
  }, [depuisMs]);

  useEffect(() => {
    let image = 0;
    const boucle = (maintenant: number) => {
      const { valeur, a } = ancre.current;
      const ici = valeur + (a === 0 ? 0 : maintenant - a);
      setLocal(ici);
      // La boucle s'arrête avec la frappe. Elle tournait tant que le composant
      // vivait, c'est-à-dire pendant toute la question puis tout le
      // projecteur : soixante rendus par seconde d'un texte qui ne bougeait
      // plus. Une nouvelle question remonte le composant et la relance.
      if (avanceeDeFrappe(texte, ici, fenetreMs, debutMs).ecrits < texte.length) {
        image = requestAnimationFrame(boucle);
      }
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [texte, fenetreMs, debutMs]);

  const { ecrits, fraction } = avanceeDeFrappe(texte, local, fenetreMs, debutMs);
  const fini = ecrits >= texte.length;

  return (
    <p className={className}>
      {texte.slice(0, ecrits)}
      {!fini && (
        // La lettre en train de venir. `aria-hidden` : un lecteur d'écran n'a
        // que faire d'un caractère qui apparaît, et lit l'énoncé complet
        // ci-dessous.
        <span aria-hidden="true" style={{ opacity: fraction }}>
          {texte[ecrits]}
        </span>
      )}
      <span aria-hidden="true" className={`duel-tete${fini ? " duel-tete--posee" : ""}`} />
      {/* L'énoncé entier, hors écran, pour qui l'écoute : la frappe est un
          effet, elle ne doit pas décider de ce qui est lisible. */}
      <span className="sr-only">{texte}</span>
    </p>
  );
}
