import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { DuelStage } from "@/components/quiz/duel-stage";
import { RoyalePlay } from "@/components/royale/royale-play";
import { getSessionUsername } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { redirectionDeSalle } from "@/lib/multi/garde-salle";
import { partiePourJoueur } from "@/lib/multi/salle";
import { matieresDuSalon } from "@/lib/quiz/matieres-du-salon";
import { navTransition } from "@/lib/nav/transition";

/**
 * La salle d'un Battle Royale.
 *
 * **LA GARDE D'APPARTENANCE EST VÉRIFIÉE ICI, AVANT LE RENDU**, et c'est la
 * seule chose de cet écran qu'un parcours pourra voir rougir.
 *
 * Pourquoi au serveur et pas dans le composant : un `interdit` (403)
 * n'atteindra JAMAIS l'écran. `useSondageAuxCharnieres` jette tout ce qui n'est
 * pas 2xx sans le lire (`if (!res.ok) return false`), donc un 403 se compte
 * comme un échec réseau — l'état resterait nul, et le composant afficherait un
 * écran de chargement avec le bandeau hors ligne, indéfiniment. C'est
 * ce que faisait `app/multi/[id]/page.tsx`, qui ne vérifiait rien : un compte
 * étranger à la salle qui ouvrait l'adresse y tournait pour toujours. Les deux
 * pages passent désormais par la même règle, lib/multi/garde-salle.ts.
 *
 * `partiePourJoueur` rend `null` dans les deux cas qui doivent renvoyer — la
 * partie n'existe pas, ou ce compte n'en fait pas partie — et c'est voulu :
 * dire lequel des deux renseignerait un inconnu sur l'existence d'une salle.
 *
 * LA GARDE DE MODE EST L'AUTRE MOITIÉ. `/api/royale/[id]?tour=n` refuse déjà
 * une partie qui n'est pas une royale (`lireResolution` rend `introuvable`),
 * mais la branche de l'état vivant, elle, répondrait : l'écran de royale se
 * dessinerait par-dessus une partie classique, avec des vies que personne ne
 * perd et un balayage qui n'arrive jamais. Un lien mal recopié atterrit donc
 * sur l'écran de son propre mode plutôt que sur un mensonge.
 */
export default async function RoyaleRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session
  const ailleurs = redirectionDeSalle(await partiePourJoueur(getDuelDb(), id, username), "royale", id);
  if (ailleurs) redirect(ailleurs);

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <RoyalePlay partieId={id} username={username} themes={await matieresDuSalon(username)} />
      </ViewTransition>
    </>
  );
}
