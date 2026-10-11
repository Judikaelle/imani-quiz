"use client";

import { type RefObject, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { Pelable } from "@/components/stickers/pelable";
import { abonnerPlanche, connu, lirePlanche, marquerDecolle, type StickerDetache } from "@/lib/stickers/planche";
import { placeDansLaPile, VISIBLES_DANS_LA_PILE } from "@/lib/stickers/pile";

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

/** La largeur d'un élément, suivie. */
function useLargeur(ref: RefObject<HTMLElement | null>): number {
  const [largeur, setLargeur] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let image = 0;
    const observateur = new ResizeObserver(([e]) => {
      cancelAnimationFrame(image);
      image = requestAnimationFrame(() => setLargeur(e.contentRect.width));
    });
    observateur.observe(el);
    return () => {
      cancelAnimationFrame(image);
      observateur.disconnect();
    };
  }, [ref]);
  return largeur;
}

/**
 * La planche, peinte : les stickers dont le support a quitté l'écran — voir
 * lib/stickers/planche.ts.
 *
 * ILS SE RANGENT EN PILE DANS LA BARRE DU HAUT, entre les boutons des coins.
 * Ils restaient à l'endroit exact où leur support les avait laissés, comme
 * sur une vitre, et se posaient donc sur l'écran suivant au petit bonheur :
 * le podium, l'en-tête du classement, la colonne des points — Pierre, le
 * 11 octobre 2026 : « les stickers cachent beaucoup trop d'information, il
 * faudrait qu'ils restent mais à un endroit qui ne cache rien ». Ils
 * restent : le dernier détaché en haut de la pile, les précédents dessous,
 * jusqu'à ce qu'on les décolle un à un.
 *
 * La bande que la pile occupe est celle que la barre système laisse libre
 * entre ses deux coins : elle la mesure et la publie (`--barre-gauche`,
 * `--barre-droite`, components/ui/system-bar.tsx).
 *
 * Montée à la racine : elle survit à la navigation. La couche laisse passer
 * le pointeur ; seul le sticker du dessus le prend.
 */
export function PlancheDeStickers() {
  const stickers = useSyncExternalStore(abonnerPlanche, lirePlanche, () => AUCUN);
  const playFx = useEffetsDuJeu();
  const pile = useRef<HTMLDivElement>(null);
  const largeur = useLargeur(pile);
  const visibles = stickers.slice(-VISIBLES_DANS_LA_PILE);
  const dessus = visibles.at(-1);
  const echelleDuDessus = dessus ? placeDansLaPile(dessus, 0, largeur).echelle : 1;
  return (
    <div
      ref={pile}
      className="pointer-events-none fixed top-4 z-40 h-10"
      style={{ left: "var(--barre-gauche, 8rem)", right: "var(--barre-droite, 13rem)" }}
      data-planche=""
    >
      {visibles.map((s, i) => (
        <DansLaPile
          key={s.id}
          sticker={s}
          profondeur={visibles.length - 1 - i}
          largeurDeLaPile={largeur}
          pile={pile}
          onDecolle={() => playFx("tear")}
        />
      ))}
      {dessus && stickers.length > 1 && (
        <span
          className="absolute top-1/2 -translate-y-1/2 rounded-full bg-card px-1.5 font-mono text-[0.65rem] font-black text-muted-foreground"
          style={{ left: `calc(50% + ${(dessus.largeur * echelleDuDessus) / 2 + 6}px)` }}
          aria-label={`${stickers.length} autocollants dans la pile`}
          data-pile-compte=""
        >
          {stickers.length}
        </span>
      )}
    </div>
  );
}

/**
 * Un sticker dans la pile. Il y vole depuis l'endroit où il s'est détaché,
 * puis s'y tient à sa profondeur ; seul celui du dessus se décolle.
 */
function DansLaPile({
  sticker,
  profondeur,
  largeurDeLaPile,
  pile,
  onDecolle,
}: {
  sticker: StickerDetache;
  profondeur: number;
  largeurDeLaPile: number;
  pile: RefObject<HTMLDivElement | null>;
  onDecolle: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const place = placeDansLaPile(sticker, profondeur, largeurDeLaPile);
  const transform = `translate(-50%, -50%) translateX(${place.decalage}px) rotate(${place.rotation}deg) scale(${place.echelle})`;

  // Le vol, une seule fois : de son support à la pile. Sans lui, on ne
  // comprendrait pas où il est passé.
  const depart = useRef(sticker.centre);
  const transformRef = useRef(transform);
  useLayoutEffect(() => {
    transformRef.current = transform;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    const p = pile.current;
    if (!el || !p || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = p.getBoundingClientRect();
    const dx = depart.current.x - (r.left + r.width / 2);
    const dy = depart.current.y - (r.top + r.height / 2);
    el.animate([{ transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px)` }, { transform: transformRef.current }], {
      duration: 650,
      easing: "cubic-bezier(0.3, 1.1, 0.5, 1)",
    });
  }, [pile]);

  return (
    <div
      ref={ref}
      className="absolute left-1/2 top-1/2 transition-transform duration-300"
      style={{ width: sticker.largeur, height: sticker.hauteur, transform, zIndex: VISIBLES_DANS_LA_PILE - profondeur }}
      data-dans-la-pile={profondeur}
    >
      {profondeur === 0 ? (
        <Pelable
          libelle={sticker.libelle}
          dos={sticker.dos}
          className="block h-full w-full"
          onDecolle={onDecolle}
          onParti={() => marquerDecolle(sticker.id)}
        >
          {sticker.rendu}
        </Pelable>
      ) : (
        <div className="h-full w-full" aria-hidden="true">
          {sticker.rendu}
        </div>
      )}
    </div>
  );
}
