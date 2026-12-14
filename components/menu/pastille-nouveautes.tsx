"use client";

import { DERNIERES_NOUVEAUTES } from "@/lib/nouveautes";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { journalDejaVu } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * Le petit signe qui dit qu'il y a du neuf à lire.
 *
 * Le journal ne servait qu'à qui pensait à l'ouvrir. Une livraison pouvait
 * donc passer inaperçue de celui-là même à qui elle était destinée — et c'est
 * arrivé, puisque le numéro de version affiché à côté de l'entrée ne se
 * remarque pas.
 *
 * ON GARDE LA DATE LUE, PAS UN OUI/NON. Un booléen resterait à « vu » au
 * jour de nouveautés suivant, et la pastille ne reviendrait jamais. La date
 * change à chaque fois : la comparaison suffit (lib/nouveautes.ts).
 *
 * Discret à dessein — un point qui cligne une fois toutes les trois secondes,
 * pas un badge rouge. Le journal est une invitation, pas une alerte.
 */
export function PastilleNouveautes() {
  // `useReglage` et non un état : le rendu serveur ne voit pas le stockage de
  // l'appareil, et le premier rendu du navigateur ne doit pas le contredire.
  const t = useT();
  const vu = useReglage(journalDejaVu, DERNIERES_NOUVEAUTES);
  if (vu === DERNIERES_NOUVEAUTES) return null;

  return (
    <span
      className="candy-bling ml-2 inline-block size-2 shrink-0 rounded-full align-middle"
      style={{ background: "var(--candy-gold)" }}
      role="status"
      aria-label={t.menu.nouveautesNonLues}
    />
  );
}
