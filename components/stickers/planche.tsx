"use client";

import { type RefObject, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useEffetsDuJeu } from "@/components/quiz/duel-sounds";
import { Pelable } from "@/components/stickers/pelable";
import { abonnerPlanche, connu, lirePlanche, margesLibres, marquerDecolle, type StickerDetache } from "@/lib/stickers/planche";
import { paquetsDe, type PlaceEnMarge, placesDansLesMarges, representantDe } from "@/lib/stickers/marges";
import { placeDansLaPile, VISIBLES_DANS_LA_PILE } from "@/lib/stickers/pile";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { titreDAutocollant } from "@/lib/album/traduire";
import { mouvementReduit } from "@/lib/a11y/mouvement";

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

/** La taille de la fenêtre, suivie ; nulle tant qu'on ne l'a pas lue. */
function useFenetre(): { largeur: number; hauteur: number } | null {
  const [fenetre, setFenetre] = useState<{ largeur: number; hauteur: number } | null>(null);
  useLayoutEffect(() => {
    const lire = () => setFenetre({ largeur: window.innerWidth, hauteur: window.innerHeight });
    lire();
    window.addEventListener("resize", lire);
    return () => window.removeEventListener("resize", lire);
  }, []);
  return fenetre;
}

/**
 * La planche, peinte : les stickers dont le support a quitté l'écran — voir
 * lib/stickers/planche.ts.
 *
 * ILS SE RANGENT DANS LES MARGES, de part et d'autre de la colonne du jeu
 * (lib/stickers/marges.ts) : la pile du milieu de la barre les ramenait à
 * 34 px de haut, en tas au-dessus de la question — Pierre, le 28 octobre 2026,
 * les voulait « sur les espaces libres sur les côtés ». Les mêmes s'y posent
 * en paquet, à une seule place (`paquetsDe`, 30 octobre 2026) : celui du
 * dessus se décolle, et découvre le suivant. La pile ne reprend que là où les
 * marges manquent : une fenêtre trop
 * étroite, ou un écran qui les occupe — la royale et ses colonnes de figures
 * (`prendreLesMarges`).
 *
 * Ni l'une ni l'autre ne les laisse où leur support les avait quittés. Ils y
 * restaient, comme sur une vitre, et se posaient donc sur l'écran suivant au
 * petit bonheur : le podium, l'en-tête du classement, la colonne des points —
 * Pierre, le 11 octobre 2026 : « les stickers cachent beaucoup trop
 * d'information, il faudrait qu'ils restent mais à un endroit qui ne cache
 * rien ». Dans la pile, le dernier détaché est dessus, les précédents
 * dessous, et seul celui du dessus se décolle.
 *
 * La bande que la pile occupe est celle que la barre système laisse libre
 * entre ses deux coins : elle la mesure et la publie (`--barre-gauche`,
 * `--barre-droite`, components/ui/system-bar.tsx).
 *
 * Montée à la racine : elle survit à la navigation. La couche laisse passer
 * le pointeur ; seuls les stickers le prennent.
 */
export function PlancheDeStickers() {
  const stickers = useSyncExternalStore(abonnerPlanche, lirePlanche, () => AUCUN);
  const libres = useSyncExternalStore(abonnerPlanche, margesLibres, () => true);
  const fenetre = useFenetre();
  const playFx = useEffetsDuJeu();
  const paquets = useMemo(() => paquetsDe(stickers), [stickers]);
  const places = libres && fenetre ? placesDansLesMarges(paquets.map(representantDe), fenetre) : null;
  if (places) {
    return (
      <div className="pointer-events-none fixed inset-0 z-40" data-planche="" data-marges="">
        {paquets.flatMap((paquet, i) => {
          const place = places[i];
          if (!place) return [];
          // Le dessus et deux en dessous : au-delà, le compte suffit.
          const visibles = paquet.membres.slice(-VISIBLES_DANS_UN_PAQUET);
          return visibles.map((s, j) => (
            <EnMarge
              key={s.id}
              sticker={s}
              place={place}
              profondeur={visibles.length - 1 - j}
              nombre={paquet.membres.length}
              onDecolle={() => playFx("tear")}
            />
          ));
        })}
      </div>
    );
  }
  return <Pile stickers={stickers} onDecolle={() => playFx("tear")} />;
}

function Pile({ stickers, onDecolle }: { stickers: readonly StickerDetache[]; onDecolle: () => void }) {
  const t = useT();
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
          onDecolle={onDecolle}
        />
      ))}
      {dessus && stickers.length > 1 && (
        <span
          className="absolute top-1/2 -translate-y-1/2 rounded-full bg-card px-1.5 font-mono text-[calc(0.65rem*var(--echelle-texte,1))] font-black text-muted-foreground"
          style={{ left: `calc(50% + ${(dessus.largeur * echelleDuDessus) / 2 + 6}px)` }}
          aria-label={t.collection.stickers.dansLaPile(stickers.length)}
          data-pile-compte=""
        >
          {stickers.length}
        </span>
      )}
    </div>
  );
}

/** Un paquet en montre trois : celui du dessus, et deux qui dépassent dessous. */
const VISIBLES_DANS_UN_PAQUET = 3;

/**
 * Un sticker dans sa marge. Il y vole depuis l'endroit où il s'est détaché,
 * puis glisse à sa place quand les autres bougent — un plus récent qui arrive
 * ne déplace rien, un plus ancien décollé fait remonter ceux d'en dessous.
 *
 * Dans un paquet, ceux d'en dessous dépassent vers le bord de l'écran — de
 * l'autre côté, ils mordraient sur la colonne — et seul celui du dessus se
 * décolle ; il porte le compte du paquet.
 */
function EnMarge({
  sticker,
  place,
  profondeur,
  nombre,
  onDecolle,
}: {
  sticker: StickerDetache;
  place: PlaceEnMarge;
  profondeur: number;
  nombre: number;
  onDecolle: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const versLeBord = (place.cote === "gauche" ? -5 : 5) * profondeur;
  const transform = `translate(-50%, -50%) translate(${versLeBord}px, ${-4 * profondeur}px) rotate(${place.rotation + (place.cote === "gauche" ? -3 : 3) * profondeur}deg) scale(${place.echelle})`;

  const depart = useRef(sticker.centre);
  const arrivee = useRef({ x: place.x, y: place.y, transform });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || mouvementReduit()) return;
    const { x, y, transform: fin } = arrivee.current;
    const dx = depart.current.x - x;
    const dy = depart.current.y - y;
    el.animate([{ transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px)` }, { transform: fin }], {
      duration: 650,
      easing: "cubic-bezier(0.3, 1.1, 0.5, 1)",
    });
  }, []);

  return (
    <div
      ref={ref}
      className="absolute transition-[left,top,transform] duration-300"
      style={{ left: place.x, top: place.y, width: sticker.largeur, height: sticker.hauteur, transform, zIndex: VISIBLES_DANS_UN_PAQUET - profondeur }}
      data-en-marge={place.cote}
      data-dans-le-paquet={profondeur}
    >
      {profondeur === 0 ? (
        <>
          <Pelable
            libelle={nombre > 1 ? t.collection.stickers.exemplaires(titreDAutocollant(t, sticker.libelle), nombre) : sticker.libelle}
            dos={sticker.dos}
            className="block h-full w-full"
            onDecolle={onDecolle}
            onParti={() => marquerDecolle(sticker.id)}
          >
            {sticker.rendu}
          </Pelable>
          {nombre > 1 && (
            <span
              aria-hidden="true"
              // Au-dessus du coin, et non dessus : grossi pour rester lisible
              // sur un sticker réduit, il cachait la fin des titres longs.
              className="pointer-events-none absolute -right-4 -top-7 grid min-w-9 place-items-center rounded-full border-[3px] px-1.5 py-0.5 font-mono text-base font-black"
              style={{ background: "var(--candy-ink)", borderColor: "#ffffff", color: "#ffffff", transform: `scale(${Math.min(1.8, 1 / place.echelle)})` }}
              data-paquet-compte={nombre}
            >
              ×{nombre}
            </span>
          )}
        </>
      ) : (
        <div className="h-full w-full" aria-hidden="true">
          {sticker.rendu}
        </div>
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
    if (!el || !p || mouvementReduit()) return;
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
