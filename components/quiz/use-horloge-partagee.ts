"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fait courir une durée servie par le serveur, en comblant l'attente entre
 * deux relevés.
 *
 * **Le serveur envoie une durée, jamais une date**, et c'est tout l'intérêt :
 * chaque machine l'ancre à son propre `Date.now()` à l'arrivée et compte à
 * partir de là. Les deux horloges murales n'ont donc jamais à être d'accord —
 * seuls comptent les écarts entre deux lectures de la même horloge.
 *
 * Le projecteur faisait ça depuis toujours ; l'écran de jeu, lui, comparait
 * une date absolue du serveur à `Date.now()` du navigateur. Une pendule
 * fausse décalait alors la phase, la barre, le verrou des propositions et le
 * temps annoncé au serveur : en retard, l'écran croyait qu'il restait du
 * temps pendant que le serveur refusait les réponses en silence ; en avance,
 * la question paraissait expirée d'emblée. Les deux écrans partagent
 * désormais cette horloge, d'où son déménagement hors de `reveal/`.
 *
 * `cle` sépare deux tours : question ou carte, un nouveau numéro réancre.
 */
export function useHorlogePartagee(serveurMs: number | null, cle: number, periodeMs: number | null = 60): number {
  const [progres, setProgres] = useState(() => ({ cle, elapsed: serveurMs ?? 0 }));
  const ancre = useRef({ serveur: 0, local: 0, cle: -1 });

  // On réancre au changement de tour, et dès que la lecture du serveur
  // s'écarte de la nôtre de plus d'un battement — c'est par là qu'un saut,
  // fait en antidatant le départ commun, atteint ce navigateur.
  useEffect(() => {
    if (serveurMs === null) return;
    const projete = ancre.current.serveur + (Date.now() - ancre.current.local);
    if (ancre.current.cle !== cle || Math.abs(projete - serveurMs) > 700) {
      ancre.current = { serveur: serveurMs, local: Date.now(), cle };
    }
  }, [serveurMs, cle]);

  // Une période nulle arrête l'horloge : rien de ce qui est à l'écran ne
  // dépend plus du temps, et chaque battement redessinait l'écran pour rien.
  useEffect(() => {
    if (periodeMs === null) return;
    const id = setInterval(() => {
      if (ancre.current.cle < 0) return;
      setProgres({ cle: ancre.current.cle, elapsed: ancre.current.serveur + (Date.now() - ancre.current.local) });
    }, periodeMs);
    return () => clearInterval(id);
  }, [periodeMs]);

  // Tant que ce tour n'est pas ancré, on rend la lecture du serveur telle
  // quelle. Zéro était rendu avant, ce qui, dans une partie, veut dire « le
  // chrono a démarré » : les propositions clignotaient un battement à chaque
  // changement de question.
  return progres.cle === cle ? progres.elapsed : (serveurMs ?? 0);
}
