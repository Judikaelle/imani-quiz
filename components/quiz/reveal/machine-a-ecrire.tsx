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

  /*
   * Une seule boucle, réarmée à chaque valeur reçue.
   *
   * Elle était en deux morceaux : l'ancre se reposait d'un côté, la boucle
   * tournait de l'autre et s'arrêtait à la fin de la frappe. Tant que
   * l'horloge n'allait que vers l'avant, ça tenait. Au banc d'essai elle
   * recule — on se replace sur la frise, on boucle un passage — et plus rien
   * ne relisait l'ancre : l'énoncé restait écrit en entier, quel que soit
   * l'endroit du reveal où l'on se trouvait.
   *
   * En réarmant la boucle sur `depuisMs`, chaque valeur reçue est rendue
   * telle quelle, et l'extrapolation ne sert plus qu'à ce pour quoi elle
   * existe : lisser l'attente entre deux nouvelles du serveur. La frappe
   * finie, la boucle s'arrête encore — une image, pas soixante par seconde.
   */
  useEffect(() => {
    ancre.current = { valeur: depuisMs, a: performance.now() };
    let image = 0;
    const boucle = (maintenant: number) => {
      const { valeur, a } = ancre.current;
      const ici = valeur + (a === 0 ? 0 : maintenant - a);
      setLocal(ici);
      if (avanceeDeFrappe(texte, ici, fenetreMs, debutMs).ecrits < texte.length) {
        image = requestAnimationFrame(boucle);
      }
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [depuisMs, texte, fenetreMs, debutMs]);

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
