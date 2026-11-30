/**
 * Les fichiers dont tout le texte affiché passe par un dictionnaire.
 *
 * Chemins depuis la racine du dépôt. `lib/i18n/fuite.test.ts` les relit et
 * refuse qu'un texte en dur y revienne : un écran traduit à moitié se voit en
 * pleine partie, pas au build. Chaque tâche de migration l'allonge.
 */
export const ECRANS_TRADUITS: readonly string[] = [
  "app/login/page.tsx",
  "components/auth/login-form.tsx",
  "lib/auth/champ-manquant.ts",
  "lib/auth/connexion.ts",
  "app/(menu)/layout.tsx",
  "app/(menu)/page.tsx",
  "app/(menu)/jouer/page.tsx",
  "components/menu/liste-du-menu.tsx",
  "components/menu/rejoindre-une-table.tsx",
  "components/menu/pastille-nouveautes.tsx",
  "components/ui/applique-apparence.tsx",
  "components/ui/applique-arrivee.tsx",
  "components/ui/avis-d-echec.tsx",
  "components/ui/bandeau-hors-ligne.tsx",
  "components/ui/croix-de-fermeture.tsx",
  "components/ui/loading-screen.tsx",
  "components/ui/modale.tsx",
  "components/ui/pause-menu.tsx",
  "components/ui/rapporteur-erreurs.tsx",
  "components/ui/route-announcer.tsx",
  "components/ui/signature.tsx",
  "components/i18n/menu-des-langues.tsx",
  "components/ui/system-bar.tsx",
  "app/error.tsx",
  "app/global-error.tsx",
  "app/not-found.tsx",
  "lib/nav/routes.ts",
  "lib/nav/pause.ts",
];
