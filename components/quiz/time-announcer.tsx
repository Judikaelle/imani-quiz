"use client";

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
 */
export function TimeAnnouncer({ secondsLeft, saignee }: { secondsLeft: number; saignee: boolean }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {timeAnnouncement(secondsLeft, { saignee }) ?? ""}
    </div>
  );
}
