"use client";

import { type KeyboardEvent, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { PHRASES, REACTIONS, type Emote } from "@/lib/figure/emotes";
import { useEmotesRecentes } from "@/components/figure/emotes-recentes";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";

/**
 * Le menu des emotes : une bulle accrochée à MA figure, sa pointe tournée
 * vers elle — pas une fenêtre au milieu de l'écran (Labo de la trappe,
 * 14 octobre 2026).
 *
 * De haut en bas : les quatre récentes, les dix réactions en grille (touches
 * 1 à 0, aussi menu fermé), puis les phrases. Les flèches parcourent les
 * boutons dans l'ordre de lecture, Échap ou un clic ailleurs referment.
 */

const LARGEUR = 292;
const ECART = 14;
const MARGE = 10;
/** Le nombre de colonnes de la grille des réactions : ↑ et ↓ sautent d'une rangée. */
const COLONNES = 5;

export function MenuEmotes({
  ancre,
  onJouer,
  onFermer,
}: {
  /** Ma figure : la bulle se pose à côté, du côté où il y a de la place. */
  ancre: HTMLElement;
  onJouer: (texte: string) => void;
  onFermer: () => void;
}) {
  const x = useT().collection.emotes;
  const recentes = useEmotesRecentes();
  const boite = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; cote: "droite" | "gauche" } | null>(null);

  usePiegeAFocus(boite as RefObject<HTMLElement | null>, true);

  // Mesurée avant d'être peinte, pour ne jamais la voir sauter d'un coin à l'autre.
  useLayoutEffect(() => {
    const a = ancre.getBoundingClientRect();
    const h = boite.current?.offsetHeight ?? 0;
    const aDroite = a.left + a.width / 2 < window.innerWidth / 2;
    let left = aDroite ? a.right + ECART : a.left - LARGEUR - ECART;
    left = Math.max(MARGE, Math.min(window.innerWidth - LARGEUR - MARGE, left));
    const top = Math.max(MARGE, Math.min(window.innerHeight - h - MARGE, a.top - 8));
    setPlace({ left, top, cote: aDroite ? "droite" : "gauche" });
  }, [ancre]);

  useEffect(() => {
    boite.current?.querySelector<HTMLButtonElement>("[data-groupe='reactions'] button")?.focus();
  }, []);

  // Un clic ailleurs referme — sauf sur ma figure, qui le fait déjà en basculant.
  useEffect(() => {
    const ailleurs = (ev: PointerEvent) => {
      const cible = ev.target as Node;
      if (boite.current?.contains(cible) || ancre.contains(cible)) return;
      onFermer();
    };
    document.addEventListener("pointerdown", ailleurs);
    return () => document.removeEventListener("pointerdown", ailleurs);
  }, [ancre, onFermer]);

  // B referme, comme toute fenêtre du jeu. Il ouvrait « Quitter la partie ? »
  // par-dessus une bulle restée ouverte : sans `aria-modal`, la manette ne la
  // savait pas fenêtre, et annonçait le retour de l'écran (audit
  // d'accessibilité du 20 novembre 2026).
  useEffect(() => {
    window.addEventListener("duel:fermer", onFermer);
    return () => window.removeEventListener("duel:fermer", onFermer);
  }, [onFermer]);

  const parcourir = (ev: KeyboardEvent) => {
    if (ev.key === "Escape") {
      // Pris ici, donc marqué : la pause, qui écoute Échap sur window, le
      // laisse passer (lib/nav/pause.ts) au lieu de s'ouvrir dans la foulée.
      ev.preventDefault();
      onFermer();
      return;
    }
    const pas = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLONNES, ArrowUp: -COLONNES }[ev.key];
    if (pas === undefined) return;
    const tous = [...(boite.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
    const i = tous.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    ev.preventDefault();
    tous[Math.max(0, Math.min(tous.length - 1, i + pas))].focus();
  };

  return createPortal(
    <div
      ref={boite}
      role="dialog"
      // Une fenêtre, pour la manette comme pour le lecteur d'écran : la croix
      // reste dans la bulle, B la referme, et Start n'ouvre pas la pause
      // par-dessus.
      aria-modal="true"
      aria-label={x.menu}
      data-cote={place?.cote}
      className="menu-emotes"
      style={{ left: place?.left ?? -9999, top: place?.top ?? 0, width: LARGEUR }}
      onKeyDown={parcourir}
    >
      {recentes.length > 0 && (
        <>
          <span className="menu-emotes__titre">{x.recentes}</span>
          <div className="menu-emotes__recentes">
            {recentes.map((e) => (
              <BoutonEmote key={e.texte} emote={e} onJouer={onJouer} />
            ))}
          </div>
        </>
      )}
      <span className="menu-emotes__titre">
        {x.reactions} <kbd>{x.touches}</kbd>
      </span>
      <div className="menu-emotes__reactions" data-groupe="reactions">
        {REACTIONS.map((e, i) => (
          <BoutonEmote key={e.texte} emote={e} touche={String((i + 1) % 10)} onJouer={onJouer} />
        ))}
      </div>
      <span className="menu-emotes__titre">{x.phrases}</span>
      <div className="menu-emotes__phrases">
        {PHRASES.map((e) => (
          <BoutonEmote key={e.texte} emote={e} onJouer={onJouer} />
        ))}
      </div>
    </div>,
    document.body,
  );
}

export function BoutonEmote({ emote, touche, onJouer }: { emote: Emote; touche?: string; onJouer: (texte: string) => void }) {
  const e = useT().collection.emotes;
  const nom = ((emote.genre === "phrase" ? e.texte : e.noms) as Record<string, string | undefined>)[emote.texte] ?? emote.nom;
  return (
    <button
      type="button"
      onClick={() => onJouer(emote.texte)}
      aria-label={touche ? e.touche(nom, touche) : nom}
      title={nom}
      data-emote={emote.texte}
    >
      {/* Une phrase se lit dans la langue ; c'est le français qui part (onJouer). */}
      <span aria-hidden="true">{emote.genre === "phrase" ? nom : emote.texte}</span>
      {touche && <kbd aria-hidden="true">{touche}</kbd>}
    </button>
  );
}
