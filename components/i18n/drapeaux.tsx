import type { Langue } from "@/lib/i18n/langues";

/**
 * Les drapeaux, dessinés en SVG et non écrits en emoji : Chrome et Edge sous
 * Windows n'ont pas de glyphe pour eux et affichent deux lettres.
 *
 * Le nom accessible vient du bouton qui les porte, d'où `aria-hidden`.
 */
type Props = { className?: string };

function Francais({ className }: Props) {
  return (
    <svg viewBox="0 0 3 2" aria-hidden="true" focusable="false" className={className}>
      <rect width="1" height="2" fill="#0055A4" />
      <rect x="1" width="1" height="2" fill="#FFFFFF" />
      <rect x="2" width="1" height="2" fill="#EF4135" />
    </svg>
  );
}

/** L'Union Jack, simplifié : les traits sont assez gras pour tenir à 20 px. */
function Britannique({ className }: Props) {
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="none" aria-hidden="true" focusable="false" className={className}>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0 0 60 30M60 0 0 30" stroke="#FFFFFF" strokeWidth="7" />
      <path d="M0 0 60 30M60 0 0 30" stroke="#C8102E" strokeWidth="3" />
      <path d="M30 0V30M0 15H60" stroke="#FFFFFF" strokeWidth="11" />
      <path d="M30 0V30M0 15H60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}

/** Sans les armoiries : illisibles à 20 px. */
function Espagnol({ className }: Props) {
  return (
    <svg viewBox="0 0 3 2" aria-hidden="true" focusable="false" className={className}>
      <rect width="3" height="2" fill="#AA151B" />
      <rect y="0.5" width="3" height="1" fill="#F1BF00" />
    </svg>
  );
}

export const DRAPEAUX: Record<Langue, (props: Props) => React.JSX.Element> = {
  fr: Francais,
  en: Britannique,
  es: Espagnol,
};
