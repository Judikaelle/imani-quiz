"use client";

import { PointsBreakdown } from "@/components/quiz/reveal/points-breakdown";
import { type ChoixDEntree, classeDEntree } from "@/lib/reveal/entrees";
import { FigureDuJoueur } from "@/components/figure/figure";
import type { DuelPointsBreakdown } from "@/lib/duel/scoring";
import { REGLAGE_ACTIF, stylePlacement, type PlacementBloc, type ReglageApparence, type ReglageRythmes } from "@/lib/reveal/reglage";

/**
 * Le décompte des deux joueurs, dans son propre panneau.
 *
 * Il vivait au pied de chaque carte de joueur, sous la certitude et la
 * réponse. Trois choses de nature différente s'y empilaient dans six
 * centimètres de large, et le décompte, arrivant en dernier, était celle qui
 * payait — six termes tassés en colonne, illisibles au moment précis où le jeu
 * demande de les lire.
 *
 * Ici les deux additions se lisent l'une sous l'autre, à la même hauteur, sur
 * toute la largeur : elles se comparent d'un regard, ce que deux colonnes
 * séparées par la bonne réponse ne permettaient pas.
 *
 * Le second joueur s'additionne après le premier — le décalage suffit à ce
 * qu'on suive les deux, là où deux lignes simultanées obligent à en choisir
 * une et à relire l'autre.
 */


export function Decompte({
  mien,
  sien,
  me,
  them,
  avatarMien,
  avatarSien,
  facteur = 1,
  apparence = REGLAGE_ACTIF.apparence,
  placement = REGLAGE_ACTIF.placements.decompte,
  rythmes = REGLAGE_ACTIF.rythmes,
  depuisMs = null,
  entree,
}: {
  mien: DuelPointsBreakdown | null;
  sien: DuelPointsBreakdown | null;
  me: string;
  them: string;
  avatarMien: string | null;
  avatarSien: string | null;
  /** Le rythme du projecteur : l'addition s'écrit à la même vitesse que le reste. */
  facteur?: number;
  /**
   * Les teintes des deux joueurs.
   *
   * Elles étaient écrites en dur ici : on réglait « ta couleur » au banc, la
   * scène entière suivait, et le décompte restait bleu. Un panneau ne promet
   * une couleur que si le bloc la lit.
   */
  apparence?: ReglageApparence;
  /** Son décalage propre, comme pour les autres blocs. */
  placement?: PlacementBloc;
  /** Le décalage entre les deux additions et le pas de chacune. */
  rythmes?: ReglageRythmes;
  /** Depuis combien de temps le panneau est à l'écran, quand une frise le pilote. Voir PointsBreakdown. */
  depuisMs?: number | null;
  /** L'entrée choisie au Banc, à la place de la chute d'origine. Voir lib/reveal/entrees.ts. */
  entree?: ChoixDEntree;
}) {
  const lignes = [
    { who: me, avatar: avatarMien, detail: mien, tone: apparence.couleurMien, retard: 0 },
    { who: them, avatar: avatarSien, detail: sien, tone: apparence.couleurSien, retard: rythmes.decompteDecalageMs * facteur },
  ];

  return (
    // Le placement et l'animation sur le MÊME élément, et c'est voulu : une
    // enveloppe le sortait de la colonne qui le comprime, et il dépassait de
    // l'écran de six pixels. C'est `animation-composition: add` qui les
    // réconcilie — voir `.duel-drop` dans app/globals.css.
    <div data-bloc="decompte" className={`${classeDEntree(entree) || "ui-arrivee"} candy-card px-5 py-2`} style={stylePlacement(placement)}>
      <p className="mb-1 text-center text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.2em] text-muted-foreground">
        Le décompte
      </p>
      <div className="flex flex-col gap-1.5">
        {lignes.map(({ who, avatar, detail, tone, retard }) => (
          <div key={who} className="flex items-center gap-2.5">
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-full text-sm"
              style={{ background: tone }}
              aria-hidden="true"
            >
              <FigureDuJoueur avatar={avatar} joueur={who} className="size-[1.6em]" />
            </span>
            <span className="w-20 shrink-0 truncate text-sm font-black">{who}</span>
            <span className="min-w-0 flex-1">
              {detail && (
                <PointsBreakdown
                  detail={detail}
                  tone={tone}
                  retardMs={retard}
                  facteur={facteur}
                  pasMs={rythmes.decomptePasMs}
                  depuisMs={depuisMs}
                />
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
