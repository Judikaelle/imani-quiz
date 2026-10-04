"use client";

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
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="ui-arrivee pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-2"
    >
      <p
        className="flex items-center gap-2 rounded-full border-[3px] px-4 py-1.5 text-xs font-black shadow-lg"
        style={{
          background: "var(--candy-lose)",
          borderColor: "rgba(0,0,0,0.25)",
          color: "#fff",
        }}
      >
        <span className="duel-pulse inline-block size-2 rounded-full bg-white" />
        {panneServeur ? "Le serveur a un souci — on réessaie…" : "Connexion perdue — on réessaie…"}
      </p>
    </div>
  );
}
