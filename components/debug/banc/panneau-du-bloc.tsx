"use client";

import { ChampCouleur } from "@/components/debug/banc/champ-couleur";
import { ChampCss, CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import type { CleDeTemps } from "@/lib/duel/reveal-script";
import { CHAMPS_DU_BLOC, tempsDuBloc } from "@/lib/reveal/reglages-du-bloc";
import {
  REGLAGE_DEFAUT,
  type BlocReglable,
  type NomDAnimation,
  type PlacementBloc,
  type ReglageApparence,
  type ReglageStickers,
  type ReglageReveal,
} from "@/lib/reveal/reglage";
import type { BlocDeScene } from "@/lib/reveal/vise";

/**
 * Tout ce qui touche UN bloc, sous les yeux.
 *
 * Les panneaux par famille — les temps ensemble, les tailles ensemble — sont
 * la bonne façon d'écrire les réglages et la mauvaise façon de les trouver.
 * Quand l'énoncé traîne, on ne se demande pas « est-ce un temps ou une
 * taille ? » : on clique l'énoncé, et on veut tout ce qui le concerne.
 *
 * Ce panneau ne détient aucun réglage en propre : il rassemble ceux qui
 * existent déjà, et les écrit dans le même profil. Régler ici ou dans l'onglet
 * de la famille revient exactement au même — c'est le CHEMIN qui change, pas
 * la donnée.
 */

/** Ce qu'un temps du scénario vaut, quel que soit l'étage où il se range. */
function lireTemps(reglage: ReglageReveal, cle: CleDeTemps): number {
  const [famille, sous] = cle.split(".");
  if (sous) {
    const groupe = reglage.temps[famille as "pariPerdu" | "extremes"];
    return groupe[sous as keyof typeof groupe];
  }
  return reglage.temps[famille as keyof typeof reglage.temps] as number;
}

/** Et la même chose pour l'écrire, sans que l'appelant ait à connaître l'étage. */
function poserTemps(reglage: ReglageReveal, cle: CleDeTemps, valeur: number): ReglageReveal {
  const [famille, sous] = cle.split(".");
  if (sous) {
    const nom = famille as "pariPerdu" | "extremes";
    return { ...reglage, temps: { ...reglage.temps, [nom]: { ...reglage.temps[nom], [sous]: valeur } } };
  }
  return { ...reglage, temps: { ...reglage.temps, [famille]: valeur } };
}

/** Le nom lisible d'un temps : sa clé, débarrassée de son étage. */
const NOM_DU_TEMPS: Record<string, string> = {
  question: "l'énoncé s'écrit",
  revelation: "la révélation",
  points: "le décompte",
  dernierAppel: "« Dernière question ! »",
  miseDuHardi: "la mise du hardi",
  reponseDuHardi: "sa réponse",
  verdict: "le verdict",
  lAutreJoueur: "l'autre joueur",
  premiereMise: "la première mise",
  secondeMise: "la seconde mise",
  reponses: "les réponses",
};

const NOM_DE_TAILLE: Record<string, [string, number, number, number, string]> = {
  enonceTexte: ["texte de l'énoncé", 0.7, 2.2, 0.05, "×"],
  colonnesTexte: ["texte des colonnes", 0.7, 1.8, 0.05, "×"],
  scoreTexte: ["texte des scores", 0.7, 2, 0.05, "×"],
  blocRayon: ["arrondi de la carte", 0, 3, 0.05, "rem"],
  macaronPx: ["diamètre d'un macaron", 40, 180, 2, "px"],
  macaronTexte: ["texte d'un macaron", 0.6, 2, 0.05, "×"],
};

const NOM_DE_COULEUR: Record<string, string> = {
  couleurMien: "ta couleur",
  couleurSien: "celle de l'adversaire",
  couleurJuste: "une bonne réponse",
  couleurRate: "une réponse ratée",
};

const NOM_DE_STICKER: Record<string, string> = {
  fenetreMs: "le sticker reste à l'écran",
  frappeDebutMs: "avant que la frappe commence",
  frappeFenetreMs: "durée de la frappe",
};

const NOM_DANIMATION: Record<NomDAnimation, string> = {
  rise: "l'entrée par le bas",
  pop: "le surgissement",
  drop: "la chute",
  slam: "le claquement",
  stinger: "l'arrivée du sticker",
  gain: "les points gagnés",
  wobble: "le balancement",
  pulse: "la pulsation",
  foulee: "la foulée",
};

export function PanneauDuBloc({
  bloc,
  reglage,
  onChange,
  clesDuScenario,
  onFermer,
}: {
  bloc: BlocDeScene;
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  /** Les temps du scénario affiché : seuls ceux-là valent d'être proposés. */
  clesDuScenario: readonly CleDeTemps[];
  onFermer: () => void;
}) {
  const champs = CHAMPS_DU_BLOC[bloc];
  const temps = tempsDuBloc(bloc, clesDuScenario);
  const placement = reglage.placements[bloc as BlocReglable];

  const poserPlacement = (suite: PlacementBloc) =>
    onChange({ ...reglage, placements: { ...reglage.placements, [bloc]: suite } });
  const poserApparence = (cle: keyof ReglageApparence, v: number | string) =>
    onChange({ ...reglage, apparence: { ...reglage.apparence, [cle]: v } });
  const poserSticker = (cle: keyof ReglageStickers, v: number) =>
    onChange({ ...reglage, stickers: { ...reglage.stickers, [cle]: v } });
  const poserAnimation = (nom: NomDAnimation, suite: Partial<{ dureeMs: number; courbe: string }>) =>
    onChange({ ...reglage, animations: { ...reglage.animations, [nom]: { ...reglage.animations[nom], ...suite } } });

  const neutre = placement.dx === 0 && placement.dy === 0 && placement.echelle === 1;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-black">{champs.nom}</h2>
          <button
            type="button"
            onClick={onFermer}
            className="shrink-0 rounded-lg border-2 border-border bg-card px-2 py-1 text-[0.65rem] font-bold text-muted-foreground"
          >
            tous les réglages
          </button>
        </div>
        <p className="text-[0.7rem] leading-snug text-muted-foreground">{champs.quoi}</p>
      </div>

      <Groupe titre="Où il se pose">
        <CurseurValeur libelle="décalage horizontal" cle={bloc} valeur={placement.dx} defaut={0} min={-100} max={100} pas={1} unite="%" onChange={(dx) => poserPlacement({ ...placement, dx })} />
        <CurseurValeur libelle="décalage vertical" cle={bloc} valeur={placement.dy} defaut={0} min={-100} max={100} pas={1} unite="%" onChange={(dy) => poserPlacement({ ...placement, dy })} />
        <CurseurValeur libelle="échelle" cle={bloc} valeur={placement.echelle} defaut={1} min={0.5} max={2} pas={0.05} unite="×" onChange={(echelle) => poserPlacement({ ...placement, echelle })} />
        <button
          type="button"
          disabled={neutre}
          onClick={() => poserPlacement({ dx: 0, dy: 0, echelle: 1 })}
          className="self-start rounded-lg border-2 border-border bg-card px-2 py-1 text-[0.65rem] font-bold text-muted-foreground disabled:opacity-40"
        >
          remettre d&apos;aplomb
        </button>
      </Groupe>

      {champs.tailles.length > 0 && (
        <Groupe titre="Sa taille">
          {champs.tailles.map((cle) => {
            const [nom, min, max, pas, unite] = NOM_DE_TAILLE[cle] ?? [cle, 0, 2, 0.05, "×"];
            return (
              <CurseurValeur
                key={cle}
                libelle={nom}
                cle={bloc}
                valeur={reglage.apparence[cle] as number}
                defaut={REGLAGE_DEFAUT.apparence[cle] as number}
                min={min}
                max={max}
                pas={pas}
                unite={unite}
                onChange={(v) => poserApparence(cle, v)}
              />
            );
          })}
        </Groupe>
      )}

      {temps.length > 0 && (
        <Groupe titre="Ses temps, dans ce scénario">
          {temps.map((cle) => (
            <CurseurValeur
              key={cle}
              libelle={NOM_DU_TEMPS[cle.split(".").pop() ?? cle] ?? cle}
              cle={bloc}
              valeur={lireTemps(reglage, cle)}
              defaut={lireTemps(REGLAGE_DEFAUT, cle)}
              min={0}
              max={9000}
              pas={100}
              unite="ms"
              onChange={(v) => onChange(poserTemps(reglage, cle, v))}
            />
          ))}
        </Groupe>
      )}

      {champs.stickers.length > 0 && (
        <Groupe titre="Son rythme">
          {champs.stickers.map((cle) => (
            <CurseurValeur
              key={cle}
              libelle={NOM_DE_STICKER[cle] ?? cle}
              cle={bloc}
              valeur={reglage.stickers[cle]}
              defaut={REGLAGE_DEFAUT.stickers[cle]}
              min={0}
              max={10_000}
              pas={100}
              unite="ms"
              onChange={(v) => poserSticker(cle, v)}
            />
          ))}
        </Groupe>
      )}

      {champs.couleurs.length > 0 && (
        <Groupe titre="Ses couleurs">
          {champs.couleurs.map((cle) => (
            <ChampCouleur
              key={cle}
              libelle={NOM_DE_COULEUR[cle] ?? cle}
              cle={bloc}
              quoi="Un jeton de la palette, une teinte prise à la roue, ou une valeur écrite à la main."
              valeur={reglage.apparence[cle] as string}
              // Les autres couleurs de CE bloc : ce sont celles qui se
              // retrouveront à côté d'elle, et dont elle doit se détacher.
              voisines={champs.couleurs
                .filter((autre) => autre !== cle)
                .map((autre) => ({ nom: NOM_DE_COULEUR[autre] ?? autre, valeur: reglage.apparence[autre] as string }))}
              onChange={(v) => poserApparence(cle, v)}
            />
          ))}
        </Groupe>
      )}

      {champs.animations.length > 0 && (
        <Groupe titre="Ses animations">
          {champs.animations.map((nom) => (
            <div key={nom} className="flex flex-col gap-2">
              <CurseurValeur
                libelle={NOM_DANIMATION[nom]}
                cle={`${bloc}-${nom}`}
                quoi="À zéro, elle ne joue plus — de quoi voir ce qu'elle apportait."
                valeur={reglage.animations[nom].dureeMs}
                defaut={REGLAGE_DEFAUT.animations[nom].dureeMs}
                min={0}
                max={4000}
                pas={20}
                unite="ms"
                onChange={(dureeMs) => poserAnimation(nom, { dureeMs })}
              />
              <ChampCss
                libelle="sa courbe"
                cle={`${bloc}-${nom}`}
                quoi="Un mot-clé CSS ou un cubic-bezier."
                valeur={reglage.animations[nom].courbe}
                onChange={(courbe) => poserAnimation(nom, { courbe })}
              />
            </div>
          ))}
        </Groupe>
      )}
    </div>
  );
}
