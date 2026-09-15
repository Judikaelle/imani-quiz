"use client";

import { TEMPOS, readTempo, writeTempo } from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

/**
 * Le rythme du projecteur, réglable.
 *
 * Ce commentaire disait le contraire, et il avait tort : « réglage d'appareil
 * et non de partie […] un joueur pressé arrive au bout avant l'autre et
 * l'attend ». Personne n'attendait. Le rythme divise une horloge PARTAGÉE,
 * donc deux écrans réglés différemment ne sont jamais sur le même temps du
 * scénario — et la carte tourne sur la demande de l'hôte, quand SON écran a
 * fini. Entre « Rapide » et « Posé », l'autre en perdait plus de la moitié.
 *
 * Ce qu'on règle ici est donc **le rythme qu'on impose quand on lance le
 * projecteur** : il est posé sur la partie à ce moment-là, et vaut ensuite
 * pour les deux. Ailleurs — banc d'essai, mode debug, projecteur regardé
 * seul — c'est ce réglage qui sert directement.
 *
 * Un composant à part parce qu'il vit à deux endroits : l'écran Options, où le
 * joueur le règle, et l'onglet Animations du mode debug, où l'on veut pouvoir
 * en changer sans quitter ce qu'on regarde.
 */
export function ChoixDuRythme({ compact = false }: { compact?: boolean }) {
  // Lu par useReglage et non par useState : le serveur ne voit pas le stockage
  // de l'appareil, et le premier rendu du navigateur ne doit pas le contredire.
  const tempo = useReglage(readTempo, "normal");

  const boutons = (
    <div className="flex flex-wrap gap-2">
      {TEMPOS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => writeTempo(t.id)}
          aria-pressed={tempo === t.id}
          className={`candy-btn text-sm ${compact ? "px-4 py-2" : "px-5 py-2.5"}`}
          style={
            tempo === t.id
              ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
              : { background: "var(--card)", borderColor: "var(--border)" }
          }
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-black">Rythme du reveal</span>
        {boutons}
        <span className="text-xs text-muted-foreground">
          Le même réglage que dans les Options — ici, il ne vaut que pour cet aperçu.
        </span>
      </div>
    );
  }

  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black">Rythme du reveal</p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        À quelle vitesse le projecteur déroule ses temps. La dixième question n&apos;a plus besoin du même suspense
        que la première. En duel, le rythme est celui de la personne qui lance le projecteur : il vaut alors pour
        les deux écrans, qui regardent la même carte.
      </p>
      {boutons}
    </div>
  );
}
