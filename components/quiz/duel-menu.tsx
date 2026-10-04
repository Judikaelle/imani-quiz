"use client";

import { useEffect, useRef, useState } from "react";
import { AVATARS } from "@/lib/duel/avatars";
import { readHideCode, writeHideCode } from "@/lib/settings";

/** 20px, tracé, currentColor — lisibles à cette taille là où un emoji ne le serait pas. */
function IconCopy() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5 15V6a2.5 2.5 0 0 1 2.5-2.5H15" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

function IconEye({ off }: { off: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.75" />
      {off && <path d="M4 20 20 4" />}
    </svg>
  );
}

/**
 * Le code du salon, avec de quoi le transmettre et de quoi le cacher.
 *
 * Le cacher sert à celui qui diffuse sa partie : le code est une invitation
 * ouverte, et le laisser à l'écran revient à ouvrir la porte à toute
 * l'audience. Le bouton copier reste donc actif quand le code est masqué —
 * c'est même là qu'il devient indispensable, puisqu'on ne peut plus le lire
 * pour le recopier.
 */
export function CodeCard({ code }: { code: string }) {
  // Initialiseur gardé pour le SSR : ce composant s'exécute aussi au rendu
  // serveur, où le réglage de l'appareil n'existe pas.
  // Même réglage que celui de l'écran Options — une seule clé, lue ici au montage.
  const [hidden, setHidden] = useState(readHideCode);
  const [copied, setCopied] = useState(false);
  const resetRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resetRef.current), []);

  const toggleHidden = () => {
    setHidden((prev) => {
      writeHideCode(!prev);
      return !prev;
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Presse-papiers refusé (permission, contexte non sécurisé) : on ne
      // prétend pas avoir copié, et surtout on ne casse pas l'écran.
      return;
    }
    setCopied(true);
    window.clearTimeout(resetRef.current);
    resetRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const iconBtn =
    "flex size-11 items-center justify-center rounded-xl border-[3px] border-border bg-card transition-colors hover:border-foreground/35";

  return (
    <div className="ui-arrivee">
      <p className="mb-2 text-sm text-muted-foreground">Partage ce code&nbsp;:</p>
      <div className="flex items-center justify-center gap-2">
        <p
          className="duel-wobble candy-card inline-block px-7 py-3 text-4xl font-black tracking-[0.3em]"
          style={{ color: hidden ? "var(--muted-foreground)" : undefined }}
        >
          {/* Même longueur masquée qu'en clair : la carte ne change pas de taille en basculant. */}
          {hidden ? "•".repeat(code.length) : code}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={copy}
            aria-label={copied ? "Code copié" : "Copier le code"}
            className={iconBtn}
            style={copied ? { borderColor: "var(--candy-win)", color: "var(--candy-win)" } : undefined}
          >
            {copied ? <IconCheck /> : <IconCopy />}
          </button>
          <button
            type="button"
            onClick={toggleHidden}
            aria-pressed={hidden}
            aria-label={hidden ? "Afficher le code" : "Masquer le code pour le stream"}
            className={iconBtn}
            style={hidden ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
          >
            <IconEye off={hidden} />
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {copied ? "Copié !" : hidden ? "Masqué pour le stream — le bouton copier fonctionne toujours." : "En stream ? Masque-le avec l'œil."}
      </p>
    </div>
  );
}

/**
 * Le choix de la figure, dans le salon.
 *
 * Par partie et non par compte — il n'existe pas de table d'utilisateurs ici,
 * et c'est de toute façon dans le salon qu'on veut choisir. Le dernier choix
 * est retenu sur l'appareil et proposé d'emblée, pour que ce soit un geste
 * facultatif plutôt qu'une case à remplir avant chaque partie.
 */
export function AvatarPicker({ chosen, onPick }: { chosen: string | null; onPick: (id: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-[0.65rem] font-black uppercase tracking-[0.25em] text-muted-foreground">Ta figure</p>
      {/*
       * Hauteur bornée, défilement vertical. À cinquante figures cette grille
       * reprend neuf lignes de boutons de 44 px sur un téléphone (mesuré à la
       * tranche 2 : +350 px de haut) dans les deux écrans qui partagent ce
       * composant — à l'époque le salon du Multijoueur et celui du duel —
       * assez pour repousser le bouton du salon sous la ligne de flottaison alors que
       * l'écran vise justement à tenir dedans (min-h-dvh ... justify-center).
       *
       * max-h-56 montre quatre rangées pleines plus un soupçon de la
       * cinquième qui dépasse : assez pour qu'on VOIE qu'il y a plus en
       * dessous, sans laisser le sélecteur manger l'écran — la convention
       * déjà posée ailleurs dans ce dépôt pour une liste qui déborde (voir
       * max-h-64 overflow-y-auto sur components/quiz/matieres-picker.tsx).
       * Le clavier et la manette l'atteignent sans réglage de plus : poser le
       * focus fait défiler son ancêtre le plus proche par défaut, et
       * lib/gamepad/use-gamepad-navigation.ts ne passe jamais
       * `preventScroll` à `.focus()`.
       */}
      <div className="flex max-h-56 flex-wrap items-center justify-center gap-1.5 overflow-y-auto">
        {AVATARS.map((a) => {
          const active = chosen === a.id;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => onPick(a.id)}
              aria-pressed={active}
              aria-label={a.label}
              title={a.label}
              className="flex size-11 items-center justify-center rounded-xl border-[3px] text-2xl transition-transform hover:-translate-y-0.5"
              style={{
                borderColor: active ? "var(--candy-gold)" : "var(--border)",
                background: active ? "var(--card)" : "transparent",
              }}
            >
              {a.emoji}
            </button>
          );
        })}
      </div>
    </div>
  );
}
