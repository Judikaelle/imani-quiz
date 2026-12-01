"use client";

import { useState } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { ChoixDeLaLangue } from "@/components/i18n/choix-de-la-langue";
import { BoutonSeDeconnecter } from "@/components/quiz/options/se-deconnecter";
import { ChoixDeLArrivee } from "@/components/quiz/choix-de-l-arrivee";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { Slider, TableauDesTouches, Toggle } from "@/components/quiz/options/controles";
import { AtelierDeFigure } from "@/components/figure/atelier";
import { FigureDuJoueur } from "@/components/figure/figure";
import { garderMaFigure, useMaFigure } from "@/components/figure/ma-figure";
import { encoderFigure, figureDe } from "@/lib/figure/figure";
import { toggleFullscreen, useIsFullscreen } from "@/lib/fullscreen";
import {
  readFxEnabled,
  readFxVolume,
  readHideCode,
  readMasquerEmotes,
  readMusicVolume,
  readPoliceLisible,
  readTailleDeTexte,
  SETTINGS_DEFAULTS,
  writeFxEnabled,
  writeFxVolume,
  writeHideCode,
  writeMasquerEmotes,
  writeMusicVolume,
  writePoliceLisible,
  writeTailleDeTexte,
} from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";
import { TAILLES_DE_TEXTE } from "@/lib/apparence";

/**
 * Le contenu de chaque rubrique.
 *
 * Tous les réglages sont lus par `useReglage` et non par `useState` : le
 * serveur ne voit pas le stockage de l'appareil, et un premier rendu du
 * navigateur qui le contredit casse l'hydratation. Le volume s'affichait en
 * toutes lettres — « 100 % » d'un côté, « 0 % » de l'autre — ce qui était
 * exactement le cas d'école.
 *
 * Écrire suffit : l'écriture prévient les abonnés et `useReglage` relit. Il
 * n'y a pas d'état local à tenir en parallèle du stockage, ce qui ferait deux
 * sources de vérité pour une seule valeur.
 */

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="candy-card flex flex-col gap-6 p-6">
      <h2 className="text-lg font-black">{titre}</h2>
      {children}
    </section>
  );
}

export function SectionAudio() {
  const t = useT().options;
  const musicVolume = useReglage(readMusicVolume, SETTINGS_DEFAULTS.musicVolume);
  const fxEnabled = useReglage(readFxEnabled, SETTINGS_DEFAULTS.fxEnabled);
  const fxVolume = useReglage(readFxVolume, SETTINGS_DEFAULTS.fxVolume);

  return (
    <Bloc titre={t.audio.titre}>
      <Slider value={musicVolume} onChange={writeMusicVolume} icon="🎵" label={t.audio.musique} tone="var(--candy-magic)" />

      {/* Une bascule, et non plus un bouton « Couper les bruitages » : le même
          geste que pour le plein écran ou le code du salon. Un bouton qui
          bascule un état sans en avoir la forme oblige à lire son libellé
          pour savoir dans quel sens il va. */}
      <Toggle
        nu
        on={fxEnabled}
        onChange={() => writeFxEnabled(!fxEnabled)}
        icon="🔔"
        tone="var(--candy-p1)"
        label={t.audio.bruitages}
        hint={t.audio.bruitagesAide}
      />
      <Slider
        value={fxVolume}
        onChange={writeFxVolume}
        icon="🔊"
        label={t.audio.volumeBruitages}
        tone="var(--candy-p1)"
        disabled={!fxEnabled}
      />
    </Bloc>
  );
}

export function SectionAffichage() {
  const t = useT().options.affichage;
  const fullscreen = useIsFullscreen();
  const hideCode = useReglage(readHideCode, SETTINGS_DEFAULTS.hideCode);
  const masquerEmotes = useReglage(readMasquerEmotes, SETTINGS_DEFAULTS.masquerEmotes);
  const policeLisible = useReglage(readPoliceLisible, false);

  return (
    <>
      <ChoixDeLaLangue />

      <Toggle
        on={fullscreen}
        onChange={toggleFullscreen}
        icon="🖥️"
        tone="var(--candy-gold)"
        label={t.pleinEcran}
        hint={t.pleinEcranAide}
      />

      <Toggle
        on={hideCode}
        onChange={() => writeHideCode(!hideCode)}
        icon="📺"
        tone="var(--candy-magic)"
        label={t.masquerCode}
        hint={t.masquerCodeAide}
      />

      {/* Une protection, à côté de l'autre réglage des parties à plusieurs :
          jouer sans recevoir les réactions de la salle. Les siennes restent
          visibles, et l'envoi possible — voir emoteAMontrer. */}
      <Toggle
        on={masquerEmotes}
        onChange={() => writeMasquerEmotes(!masquerEmotes)}
        icon="🙈"
        tone="var(--candy-p1)"
        label={t.masquerEmotes}
        hint={t.masquerEmotesAide}
      />

      <ChoixDeLaTailleDuTexte />

      {/* Sous la taille du texte : les deux servent à lire. La police change
          dans tout le jeu à l'instant, cette bascule comprise. */}
      <Toggle
        on={policeLisible}
        onChange={() => writePoliceLisible(!policeLisible)}
        icon="👓"
        tone="var(--candy-gold)"
        label={t.policeLisible}
        hint={t.policeLisibleAide}
      />

      <ChoixDeLArrivee />
    </>
  );
}

/**
 * La taille du texte, posée sur la racine (voir TAILLES_DE_TEXTE dans
 * lib/apparence.ts) : tout le jeu grandit d'un bloc, et le choix se voit à
 * l'instant où on le fait — y compris sur ce réglage.
 */
function ChoixDeLaTailleDuTexte() {
  const t = useT().options.tailleDuTexte;
  const taille = useReglage(readTailleDeTexte, 100);
  return (
    <div className="candy-card p-6">
      <p className="text-lg font-black" id="titre-taille-du-texte">
        {t.titre}
      </p>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">
        {t.aide}
      </p>
      <div role="group" aria-labelledby="titre-taille-du-texte" className="flex flex-wrap gap-2">
        {TAILLES_DE_TEXTE.map((px) => (
          <button
            key={px}
            type="button"
            onClick={() => writeTailleDeTexte(px)}
            aria-pressed={taille === px}
            className="candy-btn px-5 py-2.5 text-sm"
            style={
              taille === px
                ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                : { background: "var(--card)", borderColor: "var(--border)" }
            }
          >
            {px} %
          </button>
        ))}
      </div>
    </div>
  );
}

/** Les boutons de la manette, dans l'ordre où la fiche les liste — leur texte est dans le dictionnaire. */
const BOUTONS_MANETTE = ["croix", "a", "reglage", "b", "start"] as const;

export function SectionManette() {
  const t = useT().options.manette;
  return (
    <Bloc titre={t.titre}>
      <p className="-mt-3 text-xs text-muted-foreground">{t.aide}</p>

      <TableauDesTouches lignes={BOUTONS_MANETTE.map((id) => [t.boutons[id].touche, t.boutons[id].action] as const)} />

      {/* Les navigateurs ne révèlent une manette qu'après un appui, et
          seulement si la page a le focus : branchée avant l'ouverture du jeu,
          elle reste invisible tant qu'on n'a rien pressé. Le dire ici évite le
          réflexe de débrancher pour « réveiller » la manette. */}
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t.nonDetectee}
      </p>

      <GamepadDiagnostic />
    </Bloc>
  );
}

/**
 * Les raccourcis du clavier, qui n'étaient écrits nulle part.
 *
 * Ils existaient tous — le menu de pause à Échap, le projecteur à l'espace,
 * les flèches sur un réglage — mais il fallait les découvrir. Une manette a
 * toujours eu sa fiche ; le clavier, non.
 */
const TOUCHES_CLAVIER = ["tab", "entree", "espace", "fleches", "debutFin", "echap"] as const;

export function SectionClavier() {
  const t = useT().options.clavier;
  return (
    <Bloc titre={t.titre}>
      <p className="-mt-3 text-xs text-muted-foreground">{t.aide}</p>
      <TableauDesTouches lignes={TOUCHES_CLAVIER.map((id) => [t.touches[id].touche, t.touches[id].action] as const)} />
    </Bloc>
  );
}

export function SectionProfil({ playerName, isDemo }: { playerName: string; isDemo: boolean }) {
  const t = useT().options.profil;
  const ma = useMaFigure();
  const [atelier, setAtelier] = useState(false);

  return (
    <Bloc titre={t.titre}>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-[1.2rem] border-[3px] bg-card" style={{ borderColor: "var(--candy-gold)" }}>
          {ma && <FigureDuJoueur avatar={ma.figure} joueur={ma.joueur} className="size-14" label={t.saFigure} />}
        </span>
        <span>
          <span className="block text-lg font-black">{playerName}</span>
          <span className="block text-xs text-muted-foreground">
            {isDemo ? t.demo : t.personnel}
          </span>
        </span>
        {/* La figure suit le compte, d'un appareil à l'autre, et part dans
            chaque partie où l'on s'assoit. Elle se compose dans l'atelier,
            comme depuis la barre système ou le salon. */}
        {ma && (
          <button type="button" onClick={() => setAtelier(true)} className="candy-btn ml-auto bg-card px-4 py-2 text-sm">
            {t.modifierMaFigure}
          </button>
        )}
      </div>
      {atelier && ma && (
        <AtelierDeFigure
          depart={figureDe(ma.figure, ma.joueur)}
          nom={playerName}
          onGarder={(f) => garderMaFigure(encoderFigure(f))}
          onFermer={() => setAtelier(false)}
        />
      )}

      {/* Une confirmation d'abord : l'écran de connexion ne se remplit pas
          à la manette (voir se-deconnecter.tsx). */}
      <BoutonSeDeconnecter />
    </Bloc>
  );
}
