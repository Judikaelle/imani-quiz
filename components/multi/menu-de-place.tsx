"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";
import { type RefObject, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copierLeLienDInvitation } from "@/components/quiz/duel-menu";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";

/** Entre la bulle et sa place — et ce que la place peut glisser sans que la bulle la quitte. */
const ECART = 8;

/**
 * Ce qu'une place libre du salon propose quand on la touche : y inviter
 * quelqu'un, ou y asseoir un bot — un seul, ou un à chaque place qui reste.
 *
 * Pierre, le 31 octobre 2026. La place vide se montrait sans rien proposer,
 * et c'est pourtant là qu'on regarde quand on se demande qui manque : le code
 * était en haut, les bots dans leur tuile.
 *
 * Le code part en lien d'invitation, comme depuis le bouton à côté du code :
 * collé dans une conversation, il ouvre la table d'un clic. Les invités n'ont
 * que lui — les bots sont à l'hôte.
 *
 * Une bulle sous la place, ou au-dessus quand la place est en bas de l'écran
 * — elle l'est presque toujours, juste au-dessus du lancement. Modale pour
 * que la manette y reste : sinon le stick en sortait, et B quittait le salon
 * au lieu de refermer la bulle.
 *
 * Toujours montée, vide quand elle est fermée : le piège à focus note d'où
 * l'on vient tant que la fenêtre est fermée, pour y rendre le focus en
 * partant. Montée à l'ouverture seulement, elle le rendait au début de la
 * page.
 */
export function MenuDePlace({ ancre, ...props }: { ancre: HTMLElement | null } & Omit<Parameters<typeof Bulle>[0], "ancre" | "boite">) {
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, ancre !== null);
  return ancre && <Bulle ancre={ancre} boite={boite} {...props} />;
}

function Bulle({
  ancre,
  boite,
  code,
  restantes,
  ajouter,
  remplir,
  onFermer,
}: {
  /** La place touchée. */
  ancre: HTMLElement;
  boite: RefObject<HTMLDivElement | null>;
  code: string;
  restantes: number;
  /** Absents pour un invité. */
  ajouter?: () => void;
  remplir?: () => void;
  onFermer: () => void;
}) {
  const m = useT().multi.place;
  const [copie, setCopie] = useState(false);
  /** L'appui a-t-il commencé à côté ? Un glisser qui finit dehors ne referme rien. */
  const appuiACote = useRef(false);
  /** Où était la place à l'ouverture : la bulle s'y accroche. */
  const [ici] = useState(() => ancre.getBoundingClientRect());

  // Mêmes gestes que le choix des matières : Échap, à la capture pour ne pas
  // ouvrir la pause par-dessus ; B ; le défilement, qui laisserait la bulle
  // loin de sa place.
  //
  // Le défilement seulement s'il a emmené la place. Le navigateur annonce un
  // défilement à l'image suivante, quand il est déjà fini : celui qui venait
  // d'amener la place à l'écran — un coup de molette, ou Playwright avant
  // chaque clic — arrivait bulle ouverte, et la refermait aussitôt
  // (31 octobre 2026).
  useEffect(() => {
    const echap = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onFermer();
    };
    const defile = () => {
      const r = ancre.getBoundingClientRect();
      if (Math.abs(r.top - ici.top) > ECART || Math.abs(r.left - ici.left) > ECART) onFermer();
    };
    document.addEventListener("keydown", echap, true);
    window.addEventListener("duel:fermer", onFermer);
    window.addEventListener("scroll", defile, true);
    return () => {
      document.removeEventListener("keydown", echap, true);
      window.removeEventListener("duel:fermer", onFermer);
      window.removeEventListener("scroll", defile, true);
    };
  }, [onFermer, ancre, ici]);

  // Le lien copié se dit dans la bulle, puis elle s'en va d'elle-même.
  useEffect(() => {
    if (!copie) return;
    const t = window.setTimeout(onFermer, 1200);
    return () => window.clearTimeout(t);
  }, [copie, onFermer]);

  const LARGEUR = 272;
  const centre = ici.left + ici.width / 2;
  const left = Math.min(Math.max(centre - LARGEUR / 2, 16), window.innerWidth - LARGEUR - 16);
  const enDessous = window.innerHeight - ici.bottom > 230;
  const position = enDessous ? { top: ici.bottom + ECART } : { bottom: window.innerHeight - ici.top + ECART };

  const bouton = "candy-btn flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm";

  return createPortal(
    <div
      className="fixed inset-0 z-[60]"
      onPointerDown={(e) => {
        appuiACote.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && appuiACote.current) onFermer();
      }}
    >
      <div
        ref={boite}
        role="dialog"
        aria-modal="true"
        aria-label={m.titre}
        className="candy-card ui-arrivee fixed flex flex-col gap-2 p-3"
        style={{ left, width: LARGEUR, ...position }}
      >
        <p className="px-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.16em] text-muted-foreground">{m.titre}</p>
        <button
          type="button"
          autoFocus
          data-gamepad-default=""
          onClick={async () => {
            if (await copierLeLienDInvitation(code)) setCopie(true);
          }}
          className={bouton}
          style={copie ? { borderColor: "var(--candy-win)", color: "var(--candy-win-texte)" } : undefined}
        >
          <span aria-hidden="true">{copie ? "✓" : "🔗"}</span>
          <span aria-live="polite">{copie ? m.lienCopie : m.copierLeCode}</span>
        </button>
        {ajouter && (
          <button
            type="button"
            onClick={() => {
              ajouter();
              onFermer();
            }}
            className={bouton}
          >
            <span aria-hidden="true">🤖</span>
            {m.ajouterUnBot}
          </button>
        )}
        {/* À une place près, remplir et ajouter font le même geste. */}
        {remplir && restantes > 1 && (
          <button
            type="button"
            onClick={() => {
              remplir();
              onFermer();
            }}
            className={bouton}
          >
            <span aria-hidden="true">🤖</span>
            <span className="flex flex-col leading-tight">
              {m.remplir}
              <span className="text-xs text-muted-foreground">{m.placesRestantes(restantes)}</span>
            </span>
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
