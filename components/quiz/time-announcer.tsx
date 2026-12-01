"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { timeAnnouncement } from "@/lib/a11y/announce";

/**
 * Le temps restant, pour qui ne voit pas la barre.
 *
 * Une région vivante « polie » : elle attend que le lecteur d'écran ait fini
 * sa phrase plutôt que de couper la lecture de la question. Le texte ne change
 * qu'aux seuils (voir lib/a11y/announce.ts), sans quoi chaque seconde
 * relancerait une annonce et il deviendrait impossible d'écouter autre chose.
 *
 * Rendre le calcul dans un composant à part, plutôt qu'en ligne, évite que le
 * reste de l'écran de jeu se redessine au rythme du chrono.
 *
 * MONTÉE EN PERMANENCE, vide tant que `actif` est faux. Elle n'était montée
 * qu'en phase de réponse, donc avec son premier texte : avec un chrono de
 * 10 s, elle naissait sur « 10 secondes. », que bien des couples navigateur
 * et lecteur d'écran ne lisent pas (audit d'accessibilité du 20 novembre
 * 2026).
 */
export function TimeAnnouncer({ actif, secondsLeft, saignee }: { actif: boolean; secondsLeft: number; saignee: boolean }) {
  const t = useT();
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {actif ? (timeAnnouncement(secondsLeft, { saignee }, t) ?? "") : ""}
    </div>
  );
}
