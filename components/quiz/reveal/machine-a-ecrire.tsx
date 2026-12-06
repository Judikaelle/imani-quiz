"use client";

import { useEffect, useRef, useState } from "react";
import { avanceeDeFrappe } from "@/lib/duel/lecture";
import { useMouvementReduit } from "@/lib/a11y/mouvement";
import { readEnonceEntier } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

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
  imposee = false,
  className,
}: {
  texte: string;
  /** Temps écoulé depuis que l'énoncé a commencé à s'écrire, tel que le serveur le compte. */
  depuisMs: number;
  fenetreMs?: number;
  debutMs?: number;
  /**
   * L'horloge est-elle imposée ?
   *
   * En partie, `depuisMs` arrive du serveur quelques fois par seconde et le
   * composant comble l'attente en extrapolant : c'est ce qui fait une frappe
   * et non une saccade. Au banc d'essai, `depuisMs` EST la position — on la
   * choisit sur la frise, et elle n'avance que si on l'avance. Extrapoler y
   * revient à écrire tout seul : on se plaçait au début du reveal, et six
   * secondes plus tard l'énoncé était écrit en entier sans que rien n'ait
   * bougé.
   */
  imposee?: boolean;
  className?: string;
}) {
  // L'ancre : la dernière valeur reçue, et l'instant local où elle est
  // arrivée. La boucle d'images extrapole à partir de là.
  const ancre = useRef({ valeur: depuisMs, a: 0 });
  // Sous mouvement réduit — du système ou des Options — ou quand on l'a
  // demandé (Options › Accessibilité), l'énoncé paraît entier : la frappe est
  // un effet, et sa lecture garde sa durée.
  const mouvementReduit = useMouvementReduit();
  const enonceEntier = useReglage(readEnonceEntier, false);
  const calme = mouvementReduit || enonceEntier;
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
    // Rien à combler quand l'horloge est donnée : le rendu lit `depuisMs`
    // directement, et la boucle n'a pas lieu d'être.
    if (imposee || calme) return;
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
  }, [depuisMs, texte, fenetreMs, debutMs, imposee, calme]);

  // Imposée, l'horloge fait foi telle quelle ; libre, c'est l'extrapolation
  // qui comble l'attente entre deux nouvelles du serveur.
  const { ecrits, fraction } = calme ? { ecrits: texte.length, fraction: 1 } : avanceeDeFrappe(texte, imposee ? depuisMs : local, fenetreMs, debutMs);
  const fini = ecrits >= texte.length;

  return (
    <p className={className}>
      {/* Ce qui est déjà tapé, MASQUÉ À LA LECTURE comme tout ce qui suit : un
          lecteur d'écran ne lit que la copie entière, en bas. Sans ce masque,
          il lisait le morceau tapé puis la phrase entière — et, la frappe
          finie, la question deux fois de suite (audit d'accessibilité du
          20 novembre 2026). */}
      <span aria-hidden="true">{texte.slice(0, ecrits)}</span>
      {!fini && (
        // La lettre en train de venir, masquée elle aussi : un lecteur d'écran
        // n'a que faire d'un caractère qui apparaît.
        <span aria-hidden="true" style={{ opacity: fraction }}>
          {texte[ecrits]}
        </span>
      )}
      {/* La tête de lecture, POSÉE CONTRE LA DERNIÈRE LETTRE ÉCRITE.

          Elle était rendue après la queue invisible ci-dessous. Or cette queue
          garde sa boîte — c'est tout son objet — donc elle occupe la place de
          tout le reste de l'énoncé, souvent deux ou trois lignes : la tête se
          retrouvait collée à la fin de la dernière ligne, très loin devant ce
          qui s'écrivait. Elle passe donc avant. */}
      <span aria-hidden="true" className={`duel-tete${fini ? " duel-tete--posee" : ""}`} />
      {!fini && (
        /*
         * La fin de l'énoncé, invisible mais présente : elle tient la boîte.
         *
         * Sans elle, le paragraphe grandit à chaque lettre — d'une ligne à
         * trois — et tout ce qui l'entoure se remet en page soixante fois par
         * seconde — ce que Firefox a fini par payer en tuant le script en
         * pleine hydratation, cinq minutes d'attente là où il en fallait
         * quarante secondes. Elle tient aussi la tête de lecture en place :
         * sans boîte réservée, la ligne se réajuste sous elle.
         *
         * `visibility` et non `opacity` : elle seule retire le texte de la
         * lecture tout en lui gardant sa place.
         */
        <span aria-hidden="true" style={{ visibility: "hidden" }}>
          {texte.slice(ecrits + 1)}
        </span>
      )}
      {/* L'énoncé entier, hors écran, pour qui l'écoute : la frappe est un
          effet, elle ne doit pas décider de ce qui est lisible. */}
      <span className="sr-only">{texte}</span>
    </p>
  );
}
