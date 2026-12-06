"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { SectionApparence } from "@/components/quiz/options/apparence";
import { SectionAnimations } from "@/components/quiz/options/animations";
import { SectionAccessibilite } from "@/components/quiz/options/accessibilite";
import {
  SectionAffichage,
  SectionAudio,
  SectionClavier,
  SectionManette,
  SectionProfil,
} from "@/components/quiz/options/sections";
import { RUBRIQUE_PAR_DEFAUT, RUBRIQUES, type RubriqueId } from "@/lib/options/rubriques";

/**
 * L'écran Options : une colonne de rubriques, et la rubrique ouverte à côté.
 *
 * Les sept blocs se suivaient sur deux colonnes, tout déplié en même temps.
 * Ranger par rubriques pouvait se faire de deux façons : une grille de
 * grosses tuiles, à la Fall Guys, ou cette colonne. La grille ajoutait un
 * aller-retour pour baisser le volume — cher, pour une dizaine de réglages en
 * tout — et le jeu emploie déjà les tuiles pour son menu et pour Jouer.
 *
 * La colonne reste visible pendant qu'on règle : on sait où l'on est et ce
 * qui existe à côté. Elle ne dessine pas de boutons pleins, seulement un
 * repère doré sur la rubrique ouverte — le rangement doit se voir sans peser
 * plus lourd que ce qu'il range.
 *
 * Rien n'est à câbler pour la manette : son déplacement est géométrique et
 * suit les éléments focalisables, donc ◀ passe dans la colonne et ▶ revient
 * au panneau (voir lib/gamepad/use-gamepad-navigation.ts).
 *
 * Sans `profil`, la rubrique du compte disparaît : c'est le panneau que le
 * menu de pause ouvre en fenêtre, par-dessus une partie. Se déconnecter n'y a
 * pas sa place, et la figure s'y garderait sur le compte sans aller à la
 * partie en cours — au salon, on la retouche depuis sa place.
 */
export function OptionsPanel({ profil }: { profil?: { playerName: string; isDemo: boolean } }) {
  const t = useT().options;
  const rubriques = profil ? RUBRIQUES : RUBRIQUES.filter((r) => r.id !== "profil");
  const [ouverte, setOuverte] = useState<RubriqueId>(RUBRIQUE_PAR_DEFAUT);
  const rubrique = rubriques.find((r) => r.id === ouverte) ?? rubriques[0];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(12rem,max-content)_minmax(0,1fr)]">
      <div
        role="group"
        aria-label={t.groupeDesRubriques}
        // En ligne sur téléphone, en colonne dès qu'il y a la place : la
        // colonne resterait plus haute que large sur un écran étroit.
        className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {rubriques.map((r, i) => {
          const actif = r.id === ouverte;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setOuverte(r.id)}
              aria-pressed={actif}
              // La manette se pose sur la première rubrique, et non sur le
              // premier bouton du document — qui est celui du volume, dans la
              // barre système.
              data-gamepad-default={i === 0 ? "" : undefined}
              className="flex shrink-0 items-center gap-2.5 border-b-[3px] px-3 py-2.5 text-left transition-colors lg:w-full lg:border-b-0 lg:border-l-[3px]"
              style={{
                borderColor: actif ? "var(--candy-gold)" : "transparent",
                color: actif ? "var(--foreground)" : "var(--muted-foreground)",
              }}
            >
              <span className="text-lg leading-none">{r.icone}</span>
              <span className="text-sm font-black">{t.rubriques[r.id].label}</span>
            </button>
          );
        })}
      </div>

      {/* Nommée, parce que deux rubriques n'ont pas de titre à elles : les
          bascules d'Affichage sont déjà des cartes, et les recoiffer d'un
          en-tête ferait une carte dans une carte. */}
      <div role="region" aria-label={t.rubriques[rubrique.id].label} className="flex flex-col gap-6">
        {ouverte === "audio" && <SectionAudio />}
        {ouverte === "accessibilite" && <SectionAccessibilite lienVersLaPage={!!profil} />}
        {ouverte === "apparence" && <SectionApparence />}
        {ouverte === "animations" && <SectionAnimations />}
        {ouverte === "affichage" && <SectionAffichage />}
        {ouverte === "manette" && <SectionManette />}
        {ouverte === "clavier" && <SectionClavier />}
        {ouverte === "profil" && profil && <SectionProfil playerName={profil.playerName} isDemo={profil.isDemo} />}
      </div>
    </div>
  );
}
