"use client";

import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from "react";

/**
 * Les écrans de configuration en affiche — la maquette C, retenue par Pierre
 * le 27 octobre 2026 pour l'Entraînement, le Multijoueur et le Battle Royale,
 * puis mise en bandeau le 28 (la maquette B d'une seconde série).
 *
 * LE LANCEMENT D'ABORD. Une bannière à la couleur du mode porte le titre et la
 * porte, déjà réglée : on vient jouer, et jouer tout de suite tient en un
 * geste. Les réglages viennent dessous, en une rangée de tuiles ; chacune
 * montre sa valeur en grand, au-dessus de ses crans.
 *
 * TOUT TIENT DANS L'ÉCRAN. La bannière était haute, centrée, et portait ce
 * qu'on allait remplir — la table du Multijoueur, l'arène de la royale, sa
 * propre figure à l'Entraînement — si bien que les réglages passaient sous la
 * ligne de flottaison. Pierre, le 28 octobre : « il faut que la page ne soit
 * pas scrollable », et la table « fait doublon avec le lobby ». Elle est
 * partie, avec l'arène et la figure, déjà en haut à droite depuis la 0.63.1 ;
 * le titre et la porte se partagent maintenant une bande. Sous 768 px de
 * large, rien ne tient sur une hauteur d'écran : la bande se replie, et la
 * page défile.
 *
 * Les crans restent des crans, alors que la maquette dessinait des flèches
 * ‹ › : le pas-à-pas avait été retiré pour cacher trois valeurs sur quatre
 * (voir `Crans`), et la manette règle déjà un groupe à gauche et à droite.
 */

export function Affiche({
  surtitre,
  titre,
  accroche,
  teinte,
  children,
}: {
  /** Le mode, quand le titre est sa variante — « Multijoueur » au-dessus de « Playoffs ». */
  surtitre?: string;
  titre: string;
  accroche: string;
  /** La couleur du mode : le titre, le fond et le cadre de la bannière. */
  teinte: string;
  /** La porte, et ce qu'elle a à dire. */
  children: ReactNode;
}) {
  return (
    <section className="affiche" style={{ "--affiche": teinte } as CSSProperties}>
      <div className="affiche__titre">
        {/* Un seul titre pour l'écran, mode et variante ensemble : « Multijoueur »
            reste le nom de l'écran, et la variante dit ce que la porte lance. */}
        <h1 className="flex flex-col items-center gap-2 md:items-start">
          {surtitre && <span className="text-sm font-black uppercase tracking-[0.18em]">{surtitre}</span>}
          <span className="candy-title text-6xl leading-[0.85]" style={{ color: teinte }}>
            {titre}
          </span>
        </h1>
        <p className="max-w-md text-sm font-semibold sm:text-base">{accroche}</p>
      </div>
      <div className="affiche__porte">{children}</div>
    </section>
  );
}

/**
 * Les réglages, sous l'affiche, en une rangée — et `action` au bout de leur
 * titre : « J'ai un code », là où l'œil cherche ce qui n'est pas la porte.
 *
 * Quatre colonnes pour le Multijoueur, dont la première plus large : le
 * format, « Rapide BO3 BO5 BO7 », est le plus long des réglages, et ses
 * crans passaient sur deux lignes dans une colonne égale aux autres.
 */
export function Ajustements({
  titre,
  colonnes = 4,
  action,
  children,
}: {
  titre: string;
  colonnes?: 2 | 3 | 4;
  action?: ReactNode;
  children: ReactNode;
}) {
  const grille =
    colonnes === 4
      ? "grid-cols-2 lg:grid-cols-[minmax(0,1.15fr)_repeat(3,minmax(0,1fr))]"
      : colonnes === 3
        ? "sm:grid-cols-3"
        : "sm:grid-cols-2";
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black">{titre}</h2>
        {action}
      </div>
      <div className={`grid gap-3 ${grille}`}>{children}</div>
    </section>
  );
}

/**
 * Un réglage : son nom, sa valeur en grand, et de quoi la changer.
 *
 * `large`, il prend toute la rangée, son nom à gauche et son contrôle à
 * droite : les matières, qui n'ont pas de valeur à montrer en grand — elle se
 * lit déjà sur leur bouton.
 */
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
  if (large) {
    return (
      <div className="tuile-de-reglage candy-card col-span-full grid items-center gap-x-5 gap-y-2 p-4 md:grid-cols-[9rem_minmax(0,1fr)]">
        <h3 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">{nom}</h3>
        <div className="flex min-w-0 flex-col gap-2">
          {children}
          {note && <p className="text-xs font-bold text-muted-foreground">{note}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="tuile-de-reglage candy-card flex min-w-0 flex-col items-center gap-2 p-3 text-center">
      <h3 className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-muted-foreground">{nom}</h3>
      {valeur !== undefined && (
        <span className="flex items-center gap-2 text-4xl leading-none" style={{ fontFamily: "var(--font-display)" }}>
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
 *
 * Il s'ouvre PAR-DESSUS les réglages, sous son bouton : inséré dans la page,
 * il la poussait sous la ligne de flottaison, qu'elle ne doit plus passer.
 * Un clic à côté ou Échap le referme, comme le choix des matières.
 */
export function JaiUnCode({ children }: { children: ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const declencheur = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!ouvert) return;
    panneau.current?.querySelector("input")?.focus();
    const dehors = (e: PointerEvent) => {
      if (!boite.current?.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // À la capture, et on arrête là : sans cela le menu de pause, qui écoute
      // Échap sur la fenêtre, s'ouvrirait par-dessus.
      e.stopPropagation();
      setOuvert(false);
      declencheur.current?.focus();
    };
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", echap, true);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", echap, true);
    };
  }, [ouvert]);

  return (
    <div ref={boite} className="relative">
      <button
        ref={declencheur}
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
        <div id={id} ref={panneau} className="ui-arrivee absolute right-0 top-[calc(100%+0.6rem)] z-30 w-[min(30rem,calc(100vw-2rem))] shadow-xl">
          {children}
        </div>
      )}
    </div>
  );
}
