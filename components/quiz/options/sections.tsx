"use client";

import { useState } from "react";
import { logout } from "@/app/login/actions";
import { ChoixDeLArrivee } from "@/components/quiz/choix-de-l-arrivee";
import { ChoixDuRythme } from "@/components/quiz/choix-du-rythme";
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
  readMusicVolume,
  SETTINGS_DEFAULTS,
  writeFxEnabled,
  writeFxVolume,
  writeHideCode,
  writeMusicVolume,
} from "@/lib/settings";
import { useReglage } from "@/lib/use-reglage";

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
  const musicVolume = useReglage(readMusicVolume, SETTINGS_DEFAULTS.musicVolume);
  const fxEnabled = useReglage(readFxEnabled, SETTINGS_DEFAULTS.fxEnabled);
  const fxVolume = useReglage(readFxVolume, SETTINGS_DEFAULTS.fxVolume);

  return (
    <Bloc titre="Son">
      <Slider value={musicVolume} onChange={writeMusicVolume} icon="🎵" label="Musique" tone="var(--candy-magic)" />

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
        label="Bruitages"
        hint="Les sons du jeu : réponses, décompte, verdict."
      />
      <Slider
        value={fxVolume}
        onChange={writeFxVolume}
        icon="🔊"
        label="Volume des bruitages"
        tone="var(--candy-p1)"
        disabled={!fxEnabled}
      />
    </Bloc>
  );
}

export function SectionAffichage() {
  const fullscreen = useIsFullscreen();
  const hideCode = useReglage(readHideCode, SETTINGS_DEFAULTS.hideCode);

  return (
    <>
      <Toggle
        on={fullscreen}
        onChange={toggleFullscreen}
        icon="🖥️"
        tone="var(--candy-gold)"
        label="Plein écran"
        hint="Masque le navigateur. F11 fait la même chose de son côté, sans que la page le sache."
      />

      <Toggle
        on={hideCode}
        onChange={() => writeHideCode(!hideCode)}
        icon="📺"
        tone="var(--candy-magic)"
        label="Masquer le code du salon"
        hint="Pour diffuser sa partie : le code reste copiable, mais n'est plus lisible à l'écran."
      />

      <ChoixDuRythme />

      <ChoixDeLArrivee />
    </>
  );
}

/** Ce que fait chaque bouton, tel que lib/gamepad/lecture.ts les lit. */
const BOUTONS_MANETTE = [
  ["Croix directionnelle", "Se déplacer"],
  ["A", "Valider, ou entrer dans un réglage"],
  ["◀ ▶ en réglage", "Changer la valeur"],
  ["B", "Retour, ou sortir du réglage"],
  ["Start", "Menu de pause"],
] as const;

export function SectionManette() {
  return (
    <Bloc titre="Manette">
      <p className="-mt-3 text-xs text-muted-foreground">Branchée, elle prend la main sans réglage.</p>

      <TableauDesTouches lignes={BOUTONS_MANETTE} />

      {/* Les navigateurs ne révèlent une manette qu'après un appui, et
          seulement si la page a le focus : branchée avant l'ouverture du jeu,
          elle reste invisible tant qu'on n'a rien pressé. Le dire ici évite le
          réflexe de débrancher pour « réveiller » la manette. */}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Manette non détectée ? Clique une fois dans la fenêtre, puis appuie sur un bouton : les navigateurs n&apos;en
        révèlent l&apos;existence qu&apos;à ce moment-là. Inutile de la débrancher.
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
const TOUCHES_CLAVIER = [
  ["Tab · Maj+Tab", "Passer d'un élément au suivant"],
  ["Entrée", "Valider"],
  ["Espace", "Avancer le projecteur d'un temps"],
  ["◀ ▶", "Changer la valeur d'un réglage"],
  ["Début · Fin", "Valeur minimale ou maximale"],
  ["Échap", "Menu de pause, ou fermer une fenêtre"],
] as const;

export function SectionClavier() {
  return (
    <Bloc titre="Clavier">
      <p className="-mt-3 text-xs text-muted-foreground">Tout le jeu se joue sans la souris.</p>
      <TableauDesTouches lignes={TOUCHES_CLAVIER} />
    </Bloc>
  );
}

export function SectionProfil({ playerName, isDemo }: { playerName: string; isDemo: boolean }) {
  const ma = useMaFigure();
  const [atelier, setAtelier] = useState(false);

  return (
    <Bloc titre="Compte">
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-16 place-items-center rounded-[1.2rem] border-[3px] bg-card" style={{ borderColor: "var(--candy-gold)" }}>
          {ma && <FigureDuJoueur avatar={ma.figure} joueur={ma.joueur} className="size-14" label={`Ta figure`} />}
        </span>
        <span>
          <span className="block text-lg font-black">{playerName}</span>
          <span className="block text-xs text-muted-foreground">
            {isDemo ? "Compte de démonstration" : "Compte personnel"}
          </span>
        </span>
        {/* La figure suit le compte, d'un appareil à l'autre, et part dans
            chaque partie où l'on s'assoit. Elle se compose dans l'atelier,
            comme depuis la barre système ou le salon. */}
        {ma && (
          <button type="button" onClick={() => setAtelier(true)} className="candy-btn ml-auto bg-card px-4 py-2 text-sm">
            Modifier ma figure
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

      <button
        type="button"
        onClick={() => logout()}
        className="candy-btn self-start px-5 py-2.5 text-sm"
        style={{ background: "transparent", borderColor: "var(--border)", boxShadow: "none", color: "var(--muted-foreground)" }}
      >
        🚪 Se déconnecter
      </button>
    </Bloc>
  );
}
