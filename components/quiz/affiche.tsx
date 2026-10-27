"use client";

import { type CSSProperties, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { FigureDuJoueur } from "@/components/figure/figure";
import { figureDe, paireDe } from "@/lib/figure/figure";
import { placesDeBots } from "@/lib/multi/bots";

/**
 * Les écrans de configuration en affiche — la maquette C, retenue par Pierre
 * le 27 octobre 2026 pour l'Entraînement, le Multijoueur et le Battle Royale.
 *
 * LE LANCEMENT D'ABORD. Une bannière à la couleur du mode porte le titre, ce
 * qu'on va remplir — sa table, son arène — et la porte, déjà réglée : on vient
 * jouer, et jouer tout de suite tient en un geste. Les réglages viennent
 * dessous, en tuiles, pour qui veut ajuster ; chacune montre sa valeur en
 * grand, au-dessus de ses crans.
 *
 * Les crans restent des crans, alors que la maquette dessinait des flèches
 * ‹ › : le pas-à-pas avait été retiré pour cacher trois valeurs sur quatre
 * (voir `Crans`), et la manette règle déjà un groupe à gauche et à droite.
 */

/** Qui configure : sa figure ouvre la table. */
export interface Moi {
  joueur: string;
  avatar: string;
}

export function Affiche({
  surtitre,
  titre,
  accroche,
  teinte,
  visuel,
  children,
}: {
  /** Le mode, quand le titre est sa variante — « Multijoueur » au-dessus de « Playoffs ». */
  surtitre?: string;
  titre: string;
  accroche: string;
  /** La couleur du mode : le titre, le fond et le cadre de la bannière. */
  teinte: string;
  /** Ce qu'on va remplir : la table, l'arène, ou sa propre figure. */
  visuel: ReactNode;
  /** La porte, et ce qu'elle a à dire. */
  children: ReactNode;
}) {
  return (
    <section className="affiche" style={{ "--affiche": teinte } as CSSProperties}>
      {/* Un seul titre pour l'écran, mode et variante ensemble : « Multijoueur »
          reste le nom de l'écran, et la variante dit ce que la porte lance. */}
      <h1 className="flex flex-col items-center gap-2">
        {surtitre && <span className="text-sm font-black uppercase tracking-[0.18em]">{surtitre}</span>}
        <span className="candy-title text-6xl leading-[0.85] sm:text-8xl" style={{ color: teinte }}>
          {titre}
        </span>
      </h1>
      <p className="max-w-xl text-sm font-semibold sm:text-base">{accroche}</p>
      {visuel}
      {children}
    </section>
  );
}

/**
 * Les réglages, sous l'affiche.
 *
 * Deux colonnes par défaut, trois pour la royale : la largeur d'une tuile
 * doit laisser ses crans sur une ligne — quatre tuiles de front coupaient
 * « 5 10 15 20 » en trois plus un.
 */
export function Ajustements({ titre, colonnes = 2, children }: { titre: string; colonnes?: 2 | 3; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-black">{titre}</h2>
      <div className={colonnes === 3 ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>{children}</div>
    </section>
  );
}

/** Un réglage : son nom, sa valeur en grand, et de quoi la changer. */
export function Tuile({
  nom,
  valeur,
  note,
  large = false,
  children,
}: {
  nom: string;
  /** Absente quand le réglage se lit déjà dans son contrôle — les matières. */
  valeur?: ReactNode;
  note?: ReactNode;
  /** Toute la largeur : les matières, dont le contrôle a besoin de place. */
  large?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`candy-card flex flex-col items-center gap-3 p-5 text-center${large ? " col-span-full" : ""}`}>
      <h3 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">{nom}</h3>
      {valeur !== undefined && (
        <span className="flex items-center gap-2 text-5xl leading-none" style={{ fontFamily: "var(--font-display)" }}>
          {valeur}
        </span>
      )}
      <div className="w-full">{children}</div>
      {note && <p className="text-xs font-bold text-muted-foreground">{note}</p>}
    </div>
  );
}

/**
 * « J'ai un code » : rejoindre, rangé derrière un bouton.
 *
 * On vient bien plus souvent ouvrir une partie qu'en rejoindre une, et le
 * panneau tenait le bas de l'écran pour le cas rare. Ouvert, il donne le curseur
 * à son champ : on a le code en tête, on le tape.
 */
export function JaiUnCode({ children }: { children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const panneau = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (ouvert) panneau.current?.querySelector("input")?.focus();
  }, [ouvert]);

  return (
    <div className="flex flex-col items-end gap-3">
      <button
        type="button"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((o) => !o)}
        className="candy-btn flex items-center gap-2 px-5 py-2.5 text-sm"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", color: "#06232c" }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="15" r="4" />
          <path d="M11 12l9-9M17 6l3 3" />
        </svg>
        J&apos;ai un code
      </button>
      {ouvert && (
        <div id={id} ref={panneau} className="w-full">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * La table du Multijoueur, telle qu'elle s'ouvrira : sa propre figure, les
 * bots qu'on vient d'asseoir, et les places qui attendent le code.
 *
 * Les bots sont ceux du salon, dans le même ordre et sous les mêmes figures —
 * `placesDeBots` est la règle qui les y assied, en évitant la silhouette de
 * l'hôte. Ce qu'on voit ici, on le retrouve en entrant.
 */
export function TableDeLAffiche({ moi, bots, places }: { moi: Moi; bots: number; places: number }) {
  const assis = useMemo(
    () => placesDeBots(bots, new Set([paireDe(figureDe(moi.avatar, moi.joueur))])),
    [bots, moi.avatar, moi.joueur],
  );
  const libres = places - 1 - bots;
  return (
    <div className="flex flex-wrap items-end justify-center gap-3" data-table-de-l-affiche="">
      {assis.slice(0, Math.ceil(assis.length / 2)).map((b) => (
        <FigureDuJoueur key={b.username} avatar={b.avatar} joueur={b.username} className="size-14" vivante />
      ))}
      <span className="flex flex-col items-center gap-1">
        <span className="rounded-full p-1" style={{ boxShadow: "0 0 0 4px var(--candy-gold)" }}>
          <FigureDuJoueur avatar={moi.avatar} joueur={moi.joueur} className="size-20" vivante />
        </span>
        <span className="text-xs font-black" style={{ color: "var(--candy-gold)" }}>
          toi
        </span>
      </span>
      {assis.slice(Math.ceil(assis.length / 2)).map((b) => (
        <FigureDuJoueur key={b.username} avatar={b.avatar} joueur={b.username} className="size-14" vivante />
      ))}
      {libres > 0 && (
        <span
          className="grid size-14 place-items-center rounded-full border-[3px] border-dashed border-foreground/40 text-lg font-black"
          aria-label={`${libres} place${libres > 1 ? "s" : ""} libre${libres > 1 ? "s" : ""}`}
        >
          +{libres}
        </span>
      )}
    </div>
  );
}

/**
 * L'arène d'une royale : une pastille par place. Cinquante figures auraient
 * fait une foule illisible ; cinquante points disent le nombre d'un coup d'œil.
 */
export function AreneDeLAffiche({ bots, places }: { bots: number; places: number }) {
  const libres = places - 1 - bots;
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={`Toi, ${bots} bot${bots > 1 ? "s" : ""}, et ${libres} place${libres > 1 ? "s" : ""} libre${libres > 1 ? "s" : ""}`}
        className="grid grid-cols-10 gap-2.5 rounded-3xl bg-background/70 p-4 sm:p-5"
      >
        {Array.from({ length: places }, (_, i) => (
          <span
            key={i}
            className="size-4 rounded-full"
            style={
              i === 0
                ? { background: "var(--candy-gold)", boxShadow: "0 0 0 3px var(--foreground)" }
                : i <= bots
                  ? { background: "var(--candy-magic)" }
                  : { border: "2px dashed color-mix(in srgb, var(--foreground) 45%, transparent)" }
            }
          />
        ))}
      </div>
      <p className="text-xs font-bold">
        Toi, {bots > 0 ? `${bots} bot${bots > 1 ? "s" : ""}` : "aucun bot"}, et {libres} place{libres > 1 ? "s" : ""} pour qui a le
        code
      </p>
    </div>
  );
}
