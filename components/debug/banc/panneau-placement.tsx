"use client";

import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import { BLOCS_REGLABLES, type BlocReglable, type PlacementBloc, type ReglageReveal } from "@/lib/reveal/reglage";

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
 * Les macarons, eux, se posent bien en absolu et se traînent à la souris sur
 * la scène : ils ont leur propre onglet.
 */
const BLOCS: Record<BlocReglable, { nom: string; quoi: string }> = {
  stickers: { nom: "les stickers", quoi: "« Dernière question ! » et les annonces qui ouvrent une carte." },
  enonce: { nom: "l'énoncé", quoi: "La question qui s'écrit, et son illustration." },
  reponse: { nom: "la bonne réponse", quoi: "La carte du milieu : ce qu'il fallait répondre." },
  capsule: { nom: "la capsule", quoi: "La réponse donnée, dans sa pastille." },
  colonnes: { nom: "les colonnes", quoi: "Les deux côtés et la bonne réponse entre eux, d'un bloc." },
  tableau: { nom: "le tableau", quoi: "Les deux scores, en tête de scène." },
  frise: { nom: "la course des temps", quoi: "Les deux coureurs, avant le décompte." },
  courbe: { nom: "la courbe", quoi: "Le graphique des scores, en fin de duel." },
};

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
        libelle="décalage horizontal"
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
        libelle="décalage vertical"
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
        libelle="échelle"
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
        <Groupe key={bloc} titre={BLOCS[bloc].nom}>
          <p className="-mt-1 text-[0.7rem] leading-snug text-muted-foreground">{BLOCS[bloc].quoi}</p>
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
