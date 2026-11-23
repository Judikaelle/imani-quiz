"use client";

import { useState } from "react";
import type { TuileDuSalon } from "@/components/multi/salon-de-partie";
import { Crans } from "@/components/quiz/crans";
import { MatieresPicker } from "@/components/quiz/matieres-picker";
import { ALL_THEMES, MATCH_ROUND_COUNTS, MATCH_THEME_MODE_LABELS, MATCH_THEME_MODES, type MatchThemeMode, RANDOM_THEME } from "@/lib/duel/match-format";
import { bornesDesBots, MULTI_MAX_JOUEURS } from "@/lib/multi/regles";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import type { ThemeWithCount } from "@/lib/quiz/queries";

/**
 * Les tuiles que partagent les salons — le format, le temps, les bots — et le
 * programme des matières des Playoffs.
 *
 * Elles vivaient sur les écrans de configuration, fondus dans le salon le
 * 30 octobre 2026 : mêmes crans, mêmes libellés, mêmes noms de groupe — ceux
 * que lisent le lecteur d'écran et les parcours.
 */

/** De zéro — de vrais joueurs rejoindront au code — à la table pleine sans personne d'autre. */
export const BOTS_DU_SALON = {
  multi: [0, 1, 3, MULTI_MAX_JOUEURS - 1],
  royale: [0, 9, 24, bornesDesBots("royale").max],
} as const;

export const FORMATS: readonly (string | number)[] = ["rapide", ...MATCH_ROUND_COUNTS];

export const libelleDuFormat = (f: string | number) => (f === "rapide" ? "Rapide" : `BO${f}`);

const secondes = (v: string | number) => `${v} s`;

/** Le format : la première tuile, puisqu'elle décide des autres — Rapide, ou des Playoffs en BO3, BO5, BO7. */
export function tuileDuFormat(valeur: "rapide" | number, regler: (f: string | number) => Promise<unknown>): TuileDuSalon {
  return {
    cle: "format",
    nom: "Format",
    etiquette: "Format",
    options: FORMATS,
    valeur,
    libelle: libelleDuFormat,
    note: valeur === "rapide" ? "Une manche, un classement." : `${Math.ceil(valeur / 2)} manches gagnantes.`,
    regler,
  };
}

export function tuileDuTemps(valeur: number, regler: (v: number) => Promise<unknown>, note = "pour répondre"): TuileDuSalon {
  return {
    cle: "temps",
    nom: "Temps",
    etiquette: "Temps par question",
    options: CRANS.temps,
    valeur,
    libelle: secondes,
    note,
    regler: (v) => regler(Number(v)),
  };
}

export function tuileDesBots(mode: keyof typeof BOTS_DU_SALON, valeur: number, regler: (v: number) => Promise<unknown>): TuileDuSalon {
  return {
    cle: "bots",
    nom: "Bots",
    etiquette: "Bots à la table",
    options: BOTS_DU_SALON[mode],
    valeur,
    note: mode === "royale" ? "pour remplir l’arène" : "assis tout de suite",
    regler: (v) => regler(Number(v)),
  };
}

/**
 * Le programme des matières des Playoffs, pour l'hôte : toutes mêlées, une
 * par manche au hasard, ou une par manche choisie.
 *
 * Il part de ce que l'hôte avait réglé la dernière fois — le match ne garde
 * que les matières tirées, pas la façon de les tirer — et chaque geste repart
 * au serveur, qui tire à nouveau.
 */
export function ProgrammeDesMatieres({
  themes,
  maxRounds,
  depart,
  onChange,
}: {
  themes: ThemeWithCount[];
  maxRounds: number;
  depart: { themeMode: MatchThemeMode; themes: string[] };
  onChange: (themeMode: MatchThemeMode, parManche: string[]) => void;
}) {
  const [themeMode, setThemeMode] = useState<MatchThemeMode>(depart.themeMode);
  // Indexé par manche, jamais retaillé quand le format change : passer à un
  // format plus long retrouve ce qui avait déjà été choisi.
  const [parManche, setParManche] = useState<string[]>(depart.themes);
  const programme = (mode: MatchThemeMode, choix: string[]) =>
    onChange(
      mode,
      Array.from({ length: maxRounds }, (_, i) => choix[i] ?? ALL_THEMES),
    );

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Crans
        value={themeMode}
        options={[...MATCH_THEME_MODES]}
        label={(v) => MATCH_THEME_MODE_LABELS[v]}
        etiquette="Le programme"
        onChange={(v) => {
          setThemeMode(v);
          programme(v, parManche);
        }}
      />
      {/* Les manches côte à côte, et non l'une sous l'autre : à sept, la
          colonne passait sous la ligne de flottaison. */}
      {themeMode === "manual" && (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-2 text-left">
          {Array.from({ length: maxRounds }, (_, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[calc(0.65rem*var(--echelle-texte,1))] font-bold text-muted-foreground">Manche {i + 1}</span>
              <span className="min-w-0">
                <MatieresPicker
                  themes={themes}
                  sentinelles={[{ value: RANDOM_THEME, label: "🎲 Une matière au hasard" }]}
                  value={(parManche[i] ?? ALL_THEMES) === ALL_THEMES ? null : parManche[i]}
                  onChange={(v) => {
                    const suite = [...parManche];
                    suite[i] = v ?? ALL_THEMES;
                    setParManche(suite);
                    programme("manual", suite);
                  }}
                  etiquette={`Manche ${i + 1}`}
                  court
                />
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs font-bold text-muted-foreground">
        {themeMode === "all"
          ? "Chaque manche mélange des questions de toutes les matières."
          : themeMode === "random-per-round"
            ? "Chaque manche tire une seule matière au hasard, révélée au début de la manche — même toi, tu ne la sais pas d'avance."
            : "Chaque manche garde la sienne secrète jusqu'à ce qu'elle commence."}
      </p>
    </div>
  );
}
