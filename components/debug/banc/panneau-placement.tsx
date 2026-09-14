"use client";

import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import { MOT_DU_PLACEMENT } from "@/lib/reveal/lexique";
import { BLOCS_REGLABLES, type BlocReglable, type PlacementBloc, type ReglageReveal } from "@/lib/reveal/reglage";
import { CHAMPS_DU_BLOC } from "@/lib/reveal/reglages-du-bloc";

/**
 * Où se pose chaque bloc du projecteur, et quelle place il prend.
 *
 * Un décalage et une échelle, pas une position absolue : le projecteur est une
 * colonne, et lui imposer des coordonnées demanderait de le refaire en toile
 * posée librement — refaire le projecteur pour pouvoir le régler est le
 * mauvais sens. `translate` déplace ce qu'on voit sans toucher à la place que
 * la colonne réserve, donc un bloc se pousse où l'on veut sans pousser ses
 * voisins.
 *
 * Les macarons ont leur ligne, eux aussi : elle pousse la COUCHE entière,
 * là où leur onglet en place un seul. Essayer une bande plus haute ne
 * demande donc plus de reprendre huit positions à la main.
 */
function Placement({
  bloc,
  valeur,
  onChange,
}: {
  /** Ce qui distingue ces trois curseurs de ceux des trois autres blocs. */
  bloc: BlocReglable;
  valeur: PlacementBloc;
  onChange: (suite: PlacementBloc) => void;
}) {
  return (
    <>
      <CurseurValeur
        libelle={MOT_DU_PLACEMENT.dx.nom}
        cle={bloc}
        defaut={0}
        valeur={valeur.dx}
        min={-100}
        max={100}
        pas={1}
        unite="%"
        onChange={(dx) => onChange({ ...valeur, dx })}
      />
      <CurseurValeur
        libelle={MOT_DU_PLACEMENT.dy.nom}
        cle={bloc}
        defaut={0}
        valeur={valeur.dy}
        min={-100}
        max={100}
        pas={1}
        unite="%"
        onChange={(dy) => onChange({ ...valeur, dy })}
      />
      <CurseurValeur
        libelle={MOT_DU_PLACEMENT.echelle.nom}
        cle={bloc}
        defaut={1}
        quoi="En pourcentage du bloc lui-même : un décalage juste quelle que soit la taille de l'écran."
        valeur={valeur.echelle}
        min={0.5}
        max={2}
        pas={0.05}
        unite="×"
        onChange={(echelle) => onChange({ ...valeur, echelle })}
      />
    </>
  );
}

export function PanneauPlacement({
  reglage,
  onChange,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
}) {
  const neutre = (b: BlocReglable) => {
    const p = reglage.placements[b];
    return p.dx === 0 && p.dy === 0 && p.echelle === 1;
  };

  return (
    <div className="flex flex-col gap-7">
      {BLOCS_REGLABLES.map((bloc) => (
        <Groupe key={bloc} titre={CHAMPS_DU_BLOC[bloc].nom}>
          <p className="-mt-1 text-[0.7rem] leading-snug text-muted-foreground">{CHAMPS_DU_BLOC[bloc].quoi}</p>
          <Placement
            bloc={bloc}
            valeur={reglage.placements[bloc]}
            onChange={(suite) => onChange({ ...reglage, placements: { ...reglage.placements, [bloc]: suite } })}
          />
          <button
            type="button"
            disabled={neutre(bloc)}
            onClick={() =>
              onChange({
                ...reglage,
                placements: { ...reglage.placements, [bloc]: { dx: 0, dy: 0, echelle: 1 } },
              })
            }
            className="self-start rounded-lg border-2 border-border bg-card px-2 py-1 text-[0.65rem] font-bold text-muted-foreground disabled:opacity-40"
          >
            remettre d&apos;aplomb
          </button>
        </Groupe>
      ))}
    </div>
  );
}
