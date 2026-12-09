"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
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
 * Copie le lien qui ouvre la table — `/rejoindre/<code>` —, et dit si c'est
 * fait. Presse-papiers refusé (permission, contexte non sécurisé) : on ne
 * prétend pas avoir copié, et surtout on ne casse pas l'écran.
 */
export async function copierLeLienDInvitation(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/rejoindre/${code}`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Le code du salon, avec de quoi le transmettre et de quoi le cacher.
 *
 * Le bouton copie le lien d'invitation, et non plus le code seul : celui-ci
 * se lit à l'écran pour qui est dans la pièce ; le lien, collé dans un
 * message, assied directement à la table (app/rejoindre/[code]).
 *
 * Le cacher sert à celui qui diffuse sa partie : le code est une invitation
 * ouverte, et le laisser à l'écran revient à ouvrir la porte à toute
 * l'audience. Le bouton copier reste donc actif quand le code est masqué —
 * c'est même là qu'il devient indispensable, puisqu'on ne peut plus le lire
 * pour le recopier.
 */
export function CodeCard({ code, billet = false }: { code: string; billet?: boolean }) {
  const t = useT().quiz.codeDuSalon;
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
    if (!(await copierLeLienDInvitation(code))) return;
    setCopied(true);
    window.clearTimeout(resetRef.current);
    resetRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const iconBtn =
    "flex size-11 items-center justify-center rounded-xl border-[3px] border-border bg-card transition-colors hover:border-foreground/35";

  /*
   * En billet — le salon, depuis la piste A du 9 décembre 2026 : le code
   * n'y fait plus d'ombre au titre. Une ligne, les deux boutons à côté, et
   * le conseil du stream passe dans l'infobulle de l'œil ; seuls les
   * messages d'un geste (« Lien copié ») s'écrivent encore dessous.
   */
  if (billet) {
    const message = copied ? t.lienCopieFait : hidden ? t.masqueConseil : null;
    return (
      <div className="ui-arrivee relative flex items-center gap-2">
        <p className="text-sm text-muted-foreground">{t.partage}</p>
        <p
          data-code-du-salon=""
          className="candy-card px-4 py-1.5 text-2xl font-black tracking-[0.3em]"
          style={{ color: hidden ? "var(--muted-foreground)" : undefined }}
        >
          {hidden ? "•".repeat(code.length) : code}
        </p>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? t.lienCopie : t.copierLeLien}
          title={copied ? t.lienCopie : t.copierLeLien}
          className={iconBtn}
          style={copied ? { borderColor: "var(--candy-win)", color: "var(--candy-win-texte)" } : undefined}
        >
          {copied ? <IconCheck /> : <IconCopy />}
        </button>
        <button
          type="button"
          onClick={toggleHidden}
          aria-pressed={hidden}
          aria-label={hidden ? t.afficher : t.masquer}
          title={hidden ? t.afficher : t.streamConseil}
          className={iconBtn}
          style={hidden ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
        >
          <IconEye off={hidden} />
        </button>
        <p className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs text-muted-foreground" aria-live="polite">
          {message}
        </p>
      </div>
    );
  }

  return (
    <div className="ui-arrivee">
      <p className="mb-2 text-sm text-muted-foreground">{t.partage}</p>
      <div className="flex items-center justify-center gap-2">
        <p
          data-code-du-salon=""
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
            aria-label={copied ? t.lienCopie : t.copierLeLien}
            className={iconBtn}
            style={copied ? { borderColor: "var(--candy-win)", color: "var(--candy-win-texte)" } : undefined}
          >
            {copied ? <IconCheck /> : <IconCopy />}
          </button>
          <button
            type="button"
            onClick={toggleHidden}
            aria-pressed={hidden}
            aria-label={hidden ? t.afficher : t.masquer}
            className={iconBtn}
            style={hidden ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)" } : undefined}
          >
            <IconEye off={hidden} />
          </button>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
        {copied ? t.lienCopieFait : hidden ? t.masqueConseil : t.streamConseil}
      </p>
    </div>
  );
}
