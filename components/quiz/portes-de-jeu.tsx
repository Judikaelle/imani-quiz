"use client";

/**
 * Les grandes dalles qui lancent une partie.
 *
 * Le geste qu'on vient faire était le plus petit objet de l'écran : une pilule
 * en bas d'un panneau, sous des curseurs qu'on ne touche presque jamais. Une
 * porte est donc dimensionnée pour ce qu'elle engage, et elle dit sur elle ce
 * qu'elle va lancer — on n'a pas à relire les réglages d'à côté pour savoir ce
 * qu'on déclenche.
 *
 * Duel et Playoffs ont les mêmes deux portes ; seule la couleur change, et
 * c'est elle qui dit dans quel mode on est.
 */
export function PorteDeJeu({
  titre,
  note,
  resume,
  teinte,
  bordure,
  encre,
  principal = false,
  enCours,
  onClick,
  children,
}: {
  titre: string;
  /** Ce que la porte engage, en une ligne — « tu reçois un code à partager ». */
  note: string;
  /** Les réglages en cours, écrits sur la porte principale seulement. */
  resume?: string;
  teinte: string;
  bordure: string;
  encre: string;
  /**
   * La porte sur laquelle la manette se pose en arrivant.
   *
   * Une seule par écran : `data-gamepad-default` retient la première qui
   * accepte le focus, et en poser deux reviendrait à laisser l'ordre du
   * document décider.
   */
  principal?: boolean;
  enCours: boolean;
  onClick: () => void;
  /** L'icône, dessinée par l'appelant. */
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={enCours}
      data-gamepad-default={principal ? "" : undefined}
      onClick={onClick}
      className="candy-btn flex min-h-[9.5rem] flex-col justify-center gap-2 px-7 py-6 text-left disabled:opacity-50"
      style={{ background: teinte, borderColor: bordure, color: encre }}
    >
      {children}
      <span className="text-xl leading-tight sm:text-2xl">{enCours ? "On prépare…" : titre}</span>
      <span className="text-xs font-bold opacity-75">{note}</span>
      {resume && <span className="mt-1 text-xs font-bold opacity-60">{resume}</span>}
    </button>
  );
}

/** La même porte, mais celle du bot — même dessin partout, donc écrite une fois. */
export function PorteContreLeBot({
  titre = "Contre le bot",
  note,
  enCours,
  onClick,
}: {
  titre?: string;
  note: string;
  enCours: boolean;
  onClick: () => void;
}) {
  return (
    <PorteDeJeu
      titre={titre}
      note={note}
      teinte="var(--card)"
      bordure="var(--border)"
      encre="var(--foreground)"
      enCours={enCours}
      onClick={onClick}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--muted-foreground)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="4" y="7" width="16" height="13" rx="3" />
        <path d="M9 3v4M15 3v4" />
        <circle cx="9.5" cy="13" r="1.2" fill="var(--muted-foreground)" />
        <circle cx="14.5" cy="13" r="1.2" fill="var(--muted-foreground)" />
        <path d="M9.5 17h5" />
      </svg>
    </PorteDeJeu>
  );
}

/** Les épées croisées du duel, et le trophée des Playoffs — dessinées, jamais en emoji. */
export function IconeDuel() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#06232c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
      <path d="m13 19 6-6 3 3-6 6z" />
      <path d="m16 16 4-4" />
      <path d="M19 3h2v2l-9.5 9.5" />
    </svg>
  );
}

export function IconePlayoffs() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#150a2c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 21h8M12 17v4" />
      <path d="M6 4h12v6a6 6 0 0 1-12 0z" />
      <path d="M6 6H3v2a4 4 0 0 0 3 3.9M18 6h3v2a4 4 0 0 1-3 3.9" />
    </svg>
  );
}

/** Plusieurs silhouettes : le mode Multijoueur. */
export function IconeMulti() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#2a1c00" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M16 14.2a5 5 0 0 1 5.5 5" />
    </svg>
  );
}
