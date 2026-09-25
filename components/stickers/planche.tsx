"use client";

import { useSyncExternalStore } from "react";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { Pelable } from "@/components/stickers/pelable";
import { abonnerPlanche, connu, lirePlanche, marquerDecolle, type StickerDetache } from "@/lib/stickers/planche";

const AUCUN: readonly StickerDetache[] = [];

/**
 * Ce sticker a-t-il déjà quitté son support — décollé, ou posé sur la planche ?
 * Un écran qui repeint sa scène ne le repeint plus.
 */
export function useConnu(id: string): boolean {
  return useSyncExternalStore(
    abonnerPlanche,
    () => connu(id),
    () => false,
  );
}

/**
 * La planche, peinte : les stickers dont le support a quitté l'écran,
 * restés à leur place jusqu'à ce qu'on les décolle — voir lib/stickers/planche.ts.
 *
 * Montée à la racine, au-dessus de tout écran de jeu et sous les fenêtres de
 * confirmation : un sticker resté collé passe d'un écran à l'autre, comme
 * sur une vitre. La couche laisse passer le pointeur ; seuls les stickers le
 * prennent.
 */
export function PlancheDeStickers() {
  const stickers = useSyncExternalStore(abonnerPlanche, lirePlanche, () => AUCUN);
  const playFx = useEffetsDuJeu();
  if (stickers.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-40" data-planche="">
      {stickers.map((s) => (
        <div
          key={s.id}
          className="absolute"
          style={{ left: s.centre.x - s.largeur / 2, top: s.centre.y - s.hauteur / 2, width: s.largeur, height: s.hauteur }}
        >
          <Pelable
            libelle={s.libelle}
            dos={s.dos}
            className="block h-full w-full"
            onDecolle={() => playFx("tear")}
            onParti={() => marquerDecolle(s.id)}
          >
            {s.rendu}
          </Pelable>
        </div>
      ))}
    </div>
  );
}
