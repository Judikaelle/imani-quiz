"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";

/**
 * La croix qui referme une fenêtre, en haut à droite.
 *
 * Elle remplace les boutons « Fermer » écrits en toutes lettres : dans un
 * coin, une croix se cherche du regard toujours au même endroit, alors qu'un
 * mot se lit — donc se confond avec les autres boutons de la fenêtre, qui
 * eux demandent une décision. « Reprendre » et « Quitter » restent des mots,
 * parce qu'ils ne referment pas : ils tranchent.
 *
 * Tracée, pas écrite : un « × » typographique change de dessin d'une police à
 * l'autre et n'est jamais tout à fait centré.
 */
export function CroixDeFermeture({
  onFermer,
  className = "",
}: {
  onFermer: () => void;
  /** De quoi la poser dans un en-tête déjà construit. */
  className?: string;
}) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onFermer}
      aria-label={t.commun.fermer}
      title={t.commun.fermer}
      className={`grid size-8 shrink-0 place-items-center rounded-full border-2 border-border bg-card text-muted-foreground transition-colors hover:text-foreground ${className}`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6 L18 18 M18 6 L6 18" />
      </svg>
    </button>
  );
}
