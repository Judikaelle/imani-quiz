"use client";

import { useT } from "@/components/i18n/fournisseur-de-langue";

/**
 * Ce qu'on dit quand le serveur ne répond plus.
 *
 * Sans ça, l'écran se figeait : le chrono continuait sur l'horloge locale, la
 * question ne tournait pas, et rien ne distinguait une coupure d'un bug. Le
 * jeu ne s'arrête pas pour autant — le sondage retente en ralentissant, et
 * cette bande disparaît d'elle-même à la première réponse.
 *
 * En haut et étroite : elle informe, elle ne prend pas la main sur une partie
 * qui peut reprendre à la seconde suivante.
 *
 * Elle dit d'où vient la panne quand elle le sait : « Connexion perdue »
 * envoyait chacun vérifier son réseau quand c'était le serveur qui répondait
 * en erreur — voir estUnePanneDuServeur.
 */
export function BandeauHorsLigne({ visible, panneServeur = false }: { visible: boolean; panneServeur?: boolean }) {
  const t = useT();
  // LA RÉGION VIVANTE RESTE MONTÉE, VIDE, tant que tout va bien. Elle naissait
  // avec « Connexion perdue », et un conteneur qui apparaît en même temps que
  // son texte n'est pas lu par une bonne partie des couples navigateur et
  // lecteur d'écran : on croyait ses réponses parties (audit d'accessibilité
  // du 20 novembre 2026). Seul le contenu varie, comme dans
  // AnnonceDeSignalement.
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-2">
      {visible && (
        <p
          className="ui-arrivee flex items-center gap-2 rounded-full border-[3px] px-4 py-1.5 text-xs font-black shadow-lg"
          style={{
            background: "var(--candy-lose)",
            borderColor: "rgba(0,0,0,0.25)",
            color: "#fff",
          }}
        >
          <span aria-hidden="true" className="duel-pulse inline-block size-2 rounded-full bg-white" />
          {panneServeur ? t.horsLigne.serveur : t.horsLigne.connexion}
        </p>
      )}
    </div>
  );
}
