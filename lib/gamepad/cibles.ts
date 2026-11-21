/**
 * Ce que la croix de la manette peut atteindre.
 *
 * Real semantic elements only — every interactive control in the app is
 * already one of these (see the gamepad-nav inventory), so this needs no
 * per-screen configuration. tabindex="-1" is explicitly excluded: a few
 * controls (Stepper's own ◀/▶ buttons) stay real, clickable <button>s for
 * mouse/touch but opt out of spatial navigation because a wrapping element
 * is already the intended single target — without the exclusion here,
 * setting tabIndex={-1} on those buttons would do nothing, since
 * querySelectorAll matches on tag/attribute, not on tab-order eligibility.
 *
 * `textarea` et `select` en manquaient : la raison d'un signalement, dans
 * « Tes signalements » (components/signalement/expliquer-signalements.tsx),
 * ne s'atteignait jamais à la croix, qui passait des motifs à « Envoyer ».
 * Audit d'accessibilité du 20 novembre 2026.
 *
 * Pur, sans écran : importable d'un test.
 */
export const CIBLES_DE_LA_MANETTE = [
  'button:not(:disabled):not([tabindex="-1"])',
  'a[href]:not([tabindex="-1"])',
  'input:not([type="hidden"]):not(:disabled):not([tabindex="-1"])',
  'textarea:not(:disabled):not([tabindex="-1"])',
  'select:not(:disabled):not([tabindex="-1"])',
  '[tabindex="0"]',
].join(", ");
