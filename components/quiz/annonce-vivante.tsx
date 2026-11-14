"use client";

/**
 * Une région vivante « polie », montée une fois et dont seul le texte change.
 *
 * Montée en permanence, et non avec son texte : un conteneur qui apparaît en
 * même temps que ce qu'il dit n'est pas lu par une bonne partie des couples
 * navigateur et lecteur d'écran. Le dépôt a déjà payé ce piège (voir
 * components/signalement/annonce-de-signalement.tsx) ; l'audit
 * d'accessibilité du 14 novembre 2026 l'a retrouvé ailleurs.
 *
 * « Polie » : elle attend que le lecteur ait fini sa phrase. Le texte ne
 * change qu'aux moments qui comptent — sans quoi chaque changement relancerait
 * une annonce, et il deviendrait impossible d'écouter autre chose.
 */
export function AnnonceVivante({ texte }: { texte: string }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {texte}
    </div>
  );
}
