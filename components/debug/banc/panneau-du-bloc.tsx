"use client";

import { ChampCouleur } from "@/components/debug/banc/champ-couleur";
import { ChampCss, CurseurValeur, Groupe } from "@/components/debug/banc/controles";
import type { CleDeTemps } from "@/lib/duel/reveal-script";
import {
  BORNES_DE_LAPPARENCE,
  BORNES_DE_LINCLINAISON,
  BORNES_DU_RYTHME,
  BORNES_DUNE_ANIMATION,
  BORNES_DU_STICKER,
  BORNES_DU_TEMPS,
  MOT_DE_LANIMATION,
  MOT_DE_LAPPARENCE,
  MOT_DU_PLACEMENT,
  MOT_DU_RYTHME,
  MOT_DU_STICKER,
  MOT_DU_TEMPS,
} from "@/lib/reveal/lexique";
import { CHAMPS_DU_BLOC, tempsDuBloc } from "@/lib/reveal/reglages-du-bloc";
import { type ChoixDEntree, ENTREES } from "@/lib/reveal/entrees";
import { type ChoixDeRarete, RARETES } from "@/lib/reveal/rarete";
import { VINYLES } from "@/lib/reveal/vinyle";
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

/**
 * Ce qu'un temps du scénario vaut.
 *
 * Les temps étaient à deux étages — les partagés à plat, ceux du pari perdu et
 * des extrêmes dans un groupe à eux. Ces deux-là n'existent plus : un temps
 * nomme désormais ce qu'il pose, et tous les récits y puisent.
 */
function lireTemps(reglage: ReglageReveal, cle: CleDeTemps): number {
  return reglage.temps[cle];
}

/** Et la même chose pour l'écrire. */
function poserTemps(reglage: ReglageReveal, cle: CleDeTemps, valeur: number): ReglageReveal {
  return { ...reglage, temps: { ...reglage.temps, [cle]: valeur } };
}

export function PanneauDuBloc({
  bloc,
  reglage,
  onChange,
  clesDuScenario,
  onFermer,
  stickerImpose,
  onStickerImpose,
}: {
  bloc: BlocDeScene;
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  /** Les temps du scénario affiché : seuls ceux-là valent d'être proposés. */
  clesDuScenario: readonly CleDeTemps[];
  onFermer: () => void;
  /** Garde le sticker posé, le temps de le régler — Banc seulement. */
  stickerImpose?: boolean;
  onStickerImpose?: (v: boolean) => void;
}) {
  const champs = CHAMPS_DU_BLOC[bloc];
  const temps = tempsDuBloc(bloc, clesDuScenario);
  const placement = reglage.placements[bloc as BlocReglable];

  const poserPlacement = (suite: PlacementBloc) =>
    onChange({ ...reglage, placements: { ...reglage.placements, [bloc]: suite } });
  const poserApparence = (cle: keyof ReglageApparence, v: number | string) =>
    onChange({ ...reglage, apparence: { ...reglage.apparence, [cle]: v } });
  const poserSticker = (cle: keyof ReglageStickers, v: number | boolean) =>
    onChange({ ...reglage, stickers: { ...reglage.stickers, [cle]: v } });
  const poserAnimation = (nom: NomDAnimation, suite: Partial<{ dureeMs: number; courbe: string }>) =>
    onChange({ ...reglage, animations: { ...reglage.animations, [nom]: { ...reglage.animations[nom], ...suite } } });

  const neutre = placement.dx === 0 && placement.dy === 0 && placement.echelle === 1 && placement.rotation === 0;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          {/* Une flèche, et le nom du bloc à côté : le geste se lit sans le
              lire. « tous les réglages » disait la destination, pas le retour,
              et occupait le coin où l'œil cherche d'abord de quoi revenir. */}
          <button
            type="button"
            onClick={onFermer}
            aria-label="Revenir à la liste des blocs"
            title="Revenir à la liste des blocs"
            className="shrink-0 rounded-lg border-2 border-border bg-card px-2 py-1 text-sm font-black text-muted-foreground"
          >
            ←
          </button>
          <h2 className="text-lg font-black">{champs.nom}</h2>
        </div>
        <p className="text-[calc(0.7rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{champs.quoi}</p>
      </div>

      {bloc === "stickers" && onStickerImpose && (
        // Même geste que « le montrer même si la partie ne le déclenche pas »
        // côté macarons : sa fenêtre dure cinq secondes de scénario, et son
        // animation moins encore — sans ça, régler sa place demandait de
        // reposer la frise dessus après chaque curseur touché.
        <label className="flex items-center gap-2 text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
          <input
            type="checkbox"
            checked={stickerImpose === true}
            onChange={(e) => onStickerImpose(e.target.checked)}
            style={{ accentColor: "var(--candy-magic)" }}
          />
          ne pas le laisser disparaître — pour le régler
        </label>
      )}

      <Groupe titre="Où il se pose">
        <CurseurValeur libelle={MOT_DU_PLACEMENT.dx.nom} cle={bloc} valeur={placement.dx} defaut={0} min={-300} max={300} pas={1} unite="%" onChange={(dx) => poserPlacement({ ...placement, dx })} />
        <CurseurValeur libelle={MOT_DU_PLACEMENT.dy.nom} cle={bloc} valeur={placement.dy} defaut={0} min={-300} max={300} pas={1} unite="%" onChange={(dy) => poserPlacement({ ...placement, dy })} />
        <CurseurValeur libelle={MOT_DU_PLACEMENT.echelle.nom} cle={bloc} valeur={placement.echelle} defaut={1} min={0.5} max={2} pas={0.05} unite="×" onChange={(echelle) => poserPlacement({ ...placement, echelle })} />
        <CurseurValeur libelle={MOT_DU_PLACEMENT.rotation.nom} quoi={MOT_DU_PLACEMENT.rotation.quoi} cle={bloc} valeur={placement.rotation} defaut={0} {...BORNES_DE_LINCLINAISON} onChange={(rotation) => poserPlacement({ ...placement, rotation })} />
        <button
          type="button"
          disabled={neutre}
          onClick={() => poserPlacement({ dx: 0, dy: 0, echelle: 1, rotation: 0 })}
          className="self-start rounded-lg border-2 border-border bg-card px-2 py-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-bold text-muted-foreground disabled:opacity-40"
        >
          remettre d&apos;aplomb
        </button>
      </Groupe>

      {bloc === "stickers" && (
        <Groupe titre="Sa rareté">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Rareté des stickers">
            {([{ id: "aleatoire", nom: "au hasard", marque: "" }, ...[...RARETES].reverse()] as const).map((r) => {
              const choisie = reglage.stickers.rarete === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={choisie}
                  onClick={() => onChange({ ...reglage, stickers: { ...reglage.stickers, rarete: r.id as ChoixDeRarete } })}
                  className="rounded-lg border-2 px-2 py-1 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold"
                  style={
                    choisie
                      ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 12%, transparent)" }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                  }
                >
                  {r.marque ? `${r.marque} ` : ""}
                  {r.nom}
                </button>
              );
            })}
          </div>
          <p className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
            En partie, le hasard : {[...RARETES].reverse().map((r) => `${Math.round(r.chance * 100)} % ${r.nom}`).join(", ")}. Le tirage
            part de la question et du titre, donc les deux écrans voient la même.
          </p>
        </Groupe>
      )}

      {bloc === "stickers" && (
        <Groupe titre="Son vinyle">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Vinyle des stickers">
            {VINYLES.map((v) => {
              const choisi = reglage.stickers.vinyle === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={choisi}
                  onClick={() => onChange({ ...reglage, stickers: { ...reglage.stickers, vinyle: v.id } })}
                  className="rounded-lg border-2 px-2 py-1 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold"
                  style={
                    choisi
                      ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 12%, transparent)" }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                  }
                >
                  {v.nom}
                </button>
              );
            })}
          </div>
          <p className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
            Transparent : là où le sticker était blanc, on voit ce qu&apos;il y a dessous. Vaut pour tous les stickers
            du jeu une fois le profil rendu actif.
          </p>
        </Groupe>
      )}

      {/* Les macarons n'ont pas d'entrée commune : chacun choisit la sienne
          dans son propre panneau. Le cahier non plus : il tient la marge tout
          le projecteur et ne s'anime pas — une entrée rejouée à chaque
          question le ferait sauter sous les yeux. */}
      {bloc !== "macarons" && bloc !== "cahier" && (
        <Groupe titre="Son entrée">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Entrée — ${champs.nom}`}>
            {([{ id: "", nom: "d'origine", quoi: "Celle que le bloc a toujours eue." }, ...ENTREES] as const).map((e) => {
              const choisie = (reglage.entrees[bloc as BlocReglable] ?? "") === e.id;
              return (
                <button
                  key={e.id || "origine"}
                  type="button"
                  aria-pressed={choisie}
                  title={e.quoi}
                  onClick={() =>
                    onChange({ ...reglage, entrees: { ...reglage.entrees, [bloc]: e.id as ChoixDEntree } })
                  }
                  className="rounded-lg border-2 px-2 py-1 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold"
                  style={
                    choisie
                      ? { borderColor: "var(--candy-gold)", color: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 12%, transparent)" }
                      : { borderColor: "var(--border)", color: "var(--muted-foreground)" }
                  }
                >
                  {e.nom}
                </button>
              );
            })}
          </div>
          <p className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">
            Elle se joue quand le bloc paraît, et se rejoue en la choisissant. Au survol, ce qu&apos;elle fait.
          </p>
        </Groupe>
      )}

      {champs.tailles.length > 0 && (
        <Groupe titre="Sa taille">
          {champs.tailles.map((cle) => {
            const bornes = BORNES_DE_LAPPARENCE[cle as keyof typeof BORNES_DE_LAPPARENCE];
            return (
              <CurseurValeur
                key={cle}
                libelle={MOT_DE_LAPPARENCE[cle].nom}
                quoi={MOT_DE_LAPPARENCE[cle].quoi}
                cle={bloc}
                valeur={reglage.apparence[cle] as number}
                defaut={REGLAGE_DEFAUT.apparence[cle] as number}
                min={bornes.min}
                max={bornes.max}
                pas={bornes.pas}
                unite={bornes.unite}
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
              quoi={MOT_DU_TEMPS[cle].quoi}
              libelle={MOT_DU_TEMPS[cle].nom}
              cle={bloc}
              valeur={lireTemps(reglage, cle)}
              defaut={lireTemps(REGLAGE_DEFAUT, cle)}
              {...BORNES_DU_TEMPS}
              onChange={(v) => onChange(poserTemps(reglage, cle, v))}
            />
          ))}
        </Groupe>
      )}

      {(champs.stickers.length > 0 || champs.rythmes.length > 0) && (
        <Groupe titre="Son rythme">
          {/* Les deux familles sous un seul titre : ce sont des durées qui
              courent À L'INTÉRIEUR du bloc, par opposition aux temps du
              scénario, qui disent combien de temps il reste à l'écran. Les
              séparer aurait donné deux sections d'un curseur chacune. */}
          {champs.rythmes.map((cle) => (
            <CurseurValeur
              key={cle}
              libelle={MOT_DU_RYTHME[cle].nom}
              quoi={MOT_DU_RYTHME[cle].quoi}
              cle={bloc}
              valeur={reglage.rythmes[cle]}
              defaut={REGLAGE_DEFAUT.rythmes[cle]}
              {...BORNES_DU_RYTHME[cle]}
              onChange={(v) => onChange({ ...reglage, rythmes: { ...reglage.rythmes, [cle]: v } })}
            />
          ))}
          {champs.stickers.map((cle) => (
            <div key={cle} className={cle === "fenetreMs" && reglage.stickers.dureeIllimitee ? "pointer-events-none opacity-40" : undefined}>
              <CurseurValeur
                libelle={MOT_DU_STICKER[cle].nom}
                quoi={MOT_DU_STICKER[cle].quoi}
                cle={bloc}
                valeur={reglage.stickers[cle]}
                defaut={REGLAGE_DEFAUT.stickers[cle]}
                {...BORNES_DU_STICKER}
                onChange={(v) => poserSticker(cle, v)}
              />
            </div>
          ))}
          {bloc === "stickers" && (
            <div className="flex flex-col gap-1.5">
              <label className="flex items-center gap-2 text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={reglage.stickers.dureeIllimitee}
                  onChange={(e) => poserSticker("dureeIllimitee", e.target.checked)}
                  style={{ accentColor: "var(--candy-magic)" }}
                />
                reste indéfiniment, jusqu&apos;à ce qu&apos;on le décolle
              </label>
              <label className="flex items-center gap-2 text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
                <input
                  type="checkbox"
                  checked={reglage.stickers.empileALaQuestion}
                  onChange={(e) => poserSticker("empileALaQuestion", e.target.checked)}
                  style={{ accentColor: "var(--candy-magic)" }}
                />
                s&apos;empile d&apos;une question à l&apos;autre, au lieu d&apos;être remplacé
              </label>
            </div>
          )}
        </Groupe>
      )}

      {champs.couleurs.length > 0 && (
        <Groupe titre="Ses couleurs">
          {champs.couleurs.map((cle) => (
            <ChampCouleur
              key={cle}
              libelle={MOT_DE_LAPPARENCE[cle].nom}
              cle={bloc}
              quoi={MOT_DE_LAPPARENCE[cle].quoi}
              valeur={reglage.apparence[cle] as string}
              // Les autres couleurs de CE bloc : ce sont celles qui se
              // retrouveront à côté d'elle, et dont elle doit se détacher.
              voisines={champs.couleurs
                .filter((autre) => autre !== cle)
                .map((autre) => ({ nom: MOT_DE_LAPPARENCE[autre].nom, valeur: reglage.apparence[autre] as string }))}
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
                libelle={MOT_DE_LANIMATION[nom].nom}
                cle={`${bloc}-${nom}`}
                quoi={`${MOT_DE_LANIMATION[nom].quoi} À zéro, elle ne joue plus.`}
                valeur={reglage.animations[nom].dureeMs}
                defaut={REGLAGE_DEFAUT.animations[nom].dureeMs}
                {...BORNES_DUNE_ANIMATION}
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
