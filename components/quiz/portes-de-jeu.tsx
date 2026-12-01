"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";

/**
 * La grande porte qui lance une partie.
 *
 * Le geste qu'on vient faire était le plus petit objet de l'écran : une pilule
 * en bas d'un panneau, sous des curseurs qu'on ne touche presque jamais. Une
 * porte est donc dimensionnée pour ce qu'elle engage, et elle dit sur elle ce
 * qu'elle va lancer — on n'a pas à relire les réglages pour savoir ce qu'on
 * déclenche.
 *
 * Depuis l'affiche (27 octobre 2026, voir `components/quiz/affiche.tsx`), elle
 * tient la moitié droite de la bannière, titrée en lettres d'affiche ; ce qu'elle
 * engage — « tu reçois un code à partager » — se lit dessous, hors du bouton,
 * pour que son nom reste son titre. Les modes ont la même porte ; seule la
 * couleur change, et c'est elle qui dit dans quel mode on est.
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
}: {
  titre: string;
  /** Ce que la porte engage, en une ligne — « tu reçois un code à partager ». */
  note: string;
  /** Les réglages en cours, écrits sur la porte. */
  resume: string;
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
}) {
  const t = useT();
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        disabled={enCours}
        data-gamepad-default={principal ? "" : undefined}
        onClick={onClick}
        className="candy-btn flex min-h-[7.5rem] w-full max-w-2xl flex-col items-center justify-center gap-2 px-6 py-5 text-center disabled:opacity-50"
        style={{ background: teinte, borderColor: bordure, color: encre, borderWidth: 5 }}
      >
        <span className="text-[2rem] leading-none" style={{ fontFamily: "var(--font-display)" }}>
          {enCours ? t.quiz.porteEnCours : titre}
        </span>
        <span className="text-sm font-bold opacity-80">{resume}</span>
      </button>
      <p className="text-center text-sm font-semibold">{note}</p>
    </div>
  );
}

/** Les couleurs de chaque mode, sur sa bannière et sa porte — celles de l'écran Jouer. */
export const COULEURS_DES_MODES = {
  entrainement: { teinte: "var(--candy-win)", bordure: "var(--candy-win-deep)", encre: "#06301b" },
  multi: { teinte: "var(--candy-p2)", bordure: "var(--candy-p2-deep)", encre: "#3a0d24" },
  /* L'or, et non le rouge de sa tuile sur l'écran Jouer : `--candy-lose` est
     le jeton du FAUX, et la royale le prenait pour identité jusque sur sa
     porte. */
  royale: { teinte: "var(--candy-gold)", bordure: "color-mix(in srgb, var(--candy-gold) 62%, black)", encre: "var(--candy-ink)" },
} as const;
