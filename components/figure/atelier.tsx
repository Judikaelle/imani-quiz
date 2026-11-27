"use client";

import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FigureSvg } from "@/components/figure/figure";
import type { Cadrage } from "@/lib/figure/dessin";
import { CATEGORIES, decrireFigure, type Figure, figureAuHasard, memeFigure, nomDe } from "@/lib/figure/figure";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";

/**
 * L'atelier des figures : composer ce que les autres voient de soi.
 *
 * D'après la maquette « Atelier des figures » (11 octobre 2026), et les choix
 * de Pierre du même jour : on l'ouvre depuis la barre système ET depuis le
 * salon ; une option se choisit EN APPUYANT — A, Entrée, un clic —, et non au
 * simple passage du curseur, ce qui laisse parcourir sans rien toucher.
 *
 * C'est une fenêtre : la manette y garde ses gestes de fenêtre — la croix se
 * déplace, A choisit, B annule — et en gagne trois, que le navigateur de
 * manette annonce (lib/gamepad/use-gamepad-navigation.ts) : LB et RB changent
 * de catégorie, Y tire au hasard, Start garde. Au clavier, Q et E, R, Échap
 * et Entrée font de même, et les flèches parcourent la grille.
 *
 * Garder appelle `onGarder` avec la figure, puis referme : c'est l'écran qui
 * l'ouvre qui sait où l'écrire — le compte, et la partie au salon.
 *
 * Elle se referme aussi d'un clic à côté, ou sur sa croix — comme Annuler —, et
 * ne montre les touches de la manette qu'à qui en tient une : sans manette, ce
 * sont celles du clavier (Pierre, 28 octobre 2026 ; voir `data-touche` dans
 * globals.css).
 *
 * Quitter une figure modifiée sans la garder demande confirmation : un clic
 * à côté est vite parti. Tant que rien n'a changé, la porte dit « Fermer » et
 * n'écrit rien. Au téléphone, les boutons restent collés en bas de la fenêtre,
 * où le pouce les trouve sans défiler (Pierre, 28 octobre 2026).
 */
export function AtelierDeFigure({
  depart,
  nom,
  onGarder,
  onFermer,
}: {
  depart: Figure;
  /** Le nom affiché sous la figure. */
  nom: string;
  onGarder: (figure: Figure) => Promise<boolean | void> | boolean | void;
  onFermer: () => void;
}) {
  const [figure, setFigure] = useState(depart);
  const [categorie, setCategorie] = useState(1);
  const [message, setMessage] = useState<{ texte: string; erreur?: boolean } | null>(null);
  const [envoi, setEnvoi] = useState(false);
  /** La confirmation « Quitter sans garder ? » est ouverte. */
  const [confirmer, setConfirmer] = useState(false);
  const modifiee = !memeFigure(figure, depart);
  const boite = useRef<HTMLDivElement>(null);
  const grille = useRef<HTMLDivElement>(null);
  const onglets = useRef<HTMLDivElement>(null);
  /**
   * Le clic qui referme doit être né à côté : un glisser commencé dans la
   * fenêtre — on tire sur une vignette, on sélectionne un nom — et relâché
   * dehors ne compte pas.
   */
  const presseDehors = useRef(false);
  const presseDehorsDeLaConfirmation = useRef(false);
  const confirmation = useRef<HTMLDivElement>(null);
  /** Où était le curseur avant la confirmation : il y retourne si l'on revient. */
  const avantLaConfirmation = useRef<HTMLElement | null>(null);
  const titreId = useId();
  usePiegeAFocus(boite, true);

  const cat = CATEGORIES[categorie];

  const changerDeCategorie = useCallback((delta: number) => {
    setCategorie((c) => (c + delta + CATEGORIES.length) % CATEGORIES.length);
  }, []);

  const auHasard = useCallback(() => {
    setFigure((f) => figureAuHasard(f));
    setMessage({ texte: "Nouvelle figure tirée au hasard." });
  }, []);

  const garder = useCallback(async () => {
    if (envoi) return;
    // « Fermer » : la figure est celle d'avant, il n'y a rien à écrire.
    if (!modifiee) {
      onFermer();
      return;
    }
    setEnvoi(true);
    try {
      const ok = await onGarder(figure);
      if (ok === false) {
        setMessage({ texte: "La figure n'a pas pu être gardée. Réessaie dans un instant.", erreur: true });
        return;
      }
      onFermer();
    } catch {
      setMessage({ texte: "La figure n'a pas pu être gardée. Réessaie dans un instant.", erreur: true });
    } finally {
      setEnvoi(false);
    }
  }, [envoi, figure, modifiee, onFermer, onGarder]);

  /**
   * Fermer sans garder : tout de suite si rien n'a changé, après confirmation
   * sinon. La confirmation ouverte, la même demande — Échap, B, un clic à
   * côté — y revient : c'est le geste de recul, il ne jette rien.
   */
  const demanderFermeture = useCallback(() => {
    if (confirmer) setConfirmer(false);
    else if (modifiee) {
      avantLaConfirmation.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setConfirmer(true);
    } else onFermer();
  }, [confirmer, modifiee, onFermer]);

  // Revenir de la confirmation rend le curseur là où il était.
  useEffect(() => {
    if (confirmer) return;
    const avant = avantLaConfirmation.current;
    avantLaConfirmation.current = null;
    if (avant?.isConnected) avant.focus();
  }, [confirmer]);

  // Les gestes de la manette, annoncés par le navigateur de manette.
  // Pendant la confirmation, seuls ses gestes comptent : Y, LB et RB
  // changeraient la figure derrière elle.
  const gestes = useRef({ changerDeCategorie, auHasard, garder, demanderFermeture, confirmer });
  useEffect(() => {
    gestes.current = { changerDeCategorie, auHasard, garder, demanderFermeture, confirmer };
  });
  useEffect(() => {
    const pour = (nomDEvenement: string, faire: () => void) => {
      window.addEventListener(nomDEvenement, faire);
      return () => window.removeEventListener(nomDEvenement, faire);
    };
    const retirer = [
      pour("duel:fermer", () => gestes.current.demanderFermeture()),
      pour("duel:garder", () => void gestes.current.garder()),
      pour("duel:y", () => !gestes.current.confirmer && gestes.current.auHasard()),
      pour("duel:lb", () => !gestes.current.confirmer && gestes.current.changerDeCategorie(-1)),
      pour("duel:rb", () => !gestes.current.confirmer && gestes.current.changerDeCategorie(1)),
    ];
    return () => retirer.forEach((r) => r());
  }, []);

  // Le message s'efface de lui-même.
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(() => setMessage(null), 2_600);
    return () => window.clearTimeout(id);
  }, [message]);

  /** Garde le focus dans la même zone quand la catégorie change : l'onglet, ou l'option choisie. */
  const focaliserApres = (ou: "onglet" | "option") =>
    window.requestAnimationFrame(() => {
      const cible =
        ou === "onglet"
          ? onglets.current?.querySelector<HTMLElement>('[aria-selected="true"]')
          : (grille.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? grille.current?.querySelector<HTMLElement>("button"));
      cible?.focus();
    });

  const auClavier = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const dansLaGrille = grille.current?.contains(document.activeElement) ?? false;
    const dansLesOnglets = onglets.current?.contains(document.activeElement) ?? false;
    const touche = e.key;
    let fait = true;
    if (touche === "Escape") demanderFermeture();
    else if (touche === "q" || touche === "Q" || touche === "PageUp") {
      changerDeCategorie(-1);
      focaliserApres(dansLaGrille ? "option" : "onglet");
    } else if (touche === "e" || touche === "E" || touche === "PageDown") {
      changerDeCategorie(1);
      focaliserApres(dansLaGrille ? "option" : "onglet");
    } else if (touche === "r" || touche === "R") auHasard();
    else if (dansLesOnglets && (touche === "ArrowLeft" || touche === "ArrowRight")) {
      changerDeCategorie(touche === "ArrowLeft" ? -1 : 1);
      focaliserApres("onglet");
    } else if (dansLaGrille && touche.startsWith("Arrow")) deplacerDansLaGrille(touche);
    else fait = false;
    if (fait) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const deplacerDansLaGrille = (touche: string) => {
    const boutons = Array.from(grille.current?.querySelectorAll<HTMLElement>("button") ?? []);
    const i = boutons.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const colonnes = Math.max(1, getComputedStyle(grille.current!).gridTemplateColumns.split(" ").filter(Boolean).length);
    let j = i;
    if (touche === "ArrowLeft") j = i % colonnes === 0 ? i : i - 1;
    else if (touche === "ArrowRight") j = i % colonnes === colonnes - 1 || i === boutons.length - 1 ? i : i + 1;
    else if (touche === "ArrowUp") {
      if (i - colonnes < 0) {
        focaliserApres("onglet");
        return;
      }
      j = i - colonnes;
    } else if (touche === "ArrowDown") j = Math.min(boutons.length - 1, i + colonnes);
    boutons[j]?.focus();
  };

  /** La confirmation garde le curseur chez elle : Tab tourne sur ses trois boutons, Échap revient. */
  const auClavierDeLaConfirmation = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setConfirmer(false);
      return;
    }
    if (e.key !== "Tab") return;
    const boutons = Array.from(confirmation.current?.querySelectorAll<HTMLElement>("button") ?? []);
    const i = boutons.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    boutons[(i + (e.shiftKey ? -1 : 1) + boutons.length) % boutons.length]?.focus();
  };

  const position = cat.options.findIndex((o) => o.id === figure[cat.id]);

  // Par un portail : ouverte depuis un salon ou Options, elle hériterait du
  // contexte d'empilement de l'écran, et la barre passerait par-dessus.
  return createPortal(
    // Le fond se clique pour refermer, comme Annuler ; au clavier, c'est Échap,
    // que la fenêtre écoute déjà.
    <div
      className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/70 px-4 py-6"
      data-atelier=""
      onPointerDown={(e) => {
        presseDehors.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (presseDehors.current && e.target === e.currentTarget) demanderFermeture();
      }}
    >
      <div
        ref={boite}
        inert={confirmer}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titreId}
        data-gamepad-start="garder"
        onKeyDown={auClavier}
        className="atelier candy-card relative flex w-full max-w-4xl flex-col gap-5 p-5 sm:p-7"
      >
        <button type="button" onClick={demanderFermeture} aria-label="Fermer l'atelier" title="Fermer" className="atelier-fermer">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 pr-12">
          <h2 id={titreId} className="candy-title text-4xl" style={{ color: "var(--candy-gold)" }}>
            Ta figure
          </h2>
          <p className="text-sm text-muted-foreground">Ce que les autres voient de toi, du salon jusqu&apos;à la trappe.</p>
        </div>

        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
          <div className="atelier-scene">
            <span className="atelier-rayons" aria-hidden="true" />
            <FigureSvg figure={figure} cadrage="entier" vivante ombre label={`${nom} : ${decrireFigure(figure)}`} className="atelier-apercu" />
            <span className="atelier-plaque">{nom}</span>
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <div ref={onglets} role="tablist" aria-label="Ce qu'on règle" className="flex flex-wrap gap-2">
              {CATEGORIES.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  id={`${titreId}-${c.id}`}
                  aria-selected={i === categorie}
                  aria-controls={`${titreId}-grille`}
                  tabIndex={i === categorie ? 0 : -1}
                  autoFocus={i === categorie}
                  data-gamepad-default={i === categorie ? "" : undefined}
                  onClick={() => setCategorie(i)}
                  className="atelier-onglet"
                >
                  {c.id === "couleur" && <span className="atelier-point" style={{ background: `#${figure.couleur}` }} aria-hidden="true" />}
                  {c.nom}
                </button>
              ))}
            </div>

            <p className="flex items-baseline gap-2 text-sm text-muted-foreground" aria-live="polite">
              <span>{cat.nom}</span>
              <strong className="font-black text-foreground">{nomDe(cat.id, figure[cat.id])}</strong>
              <span className="ml-auto font-mono text-xs tabular-nums">
                {position + 1} / {cat.options.length}
              </span>
            </p>

            <div
              ref={grille}
              id={`${titreId}-grille`}
              role="tabpanel"
              aria-labelledby={`${titreId}-${cat.id}`}
              className="atelier-grille"
              data-categorie={cat.id}
            >
              {cat.options.map((o) => {
                const choisie = figure[cat.id] === o.id;
                const avec = { ...figure, [cat.id]: o.id } as Figure;
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={choisie}
                    aria-label={o.nom}
                    title={o.nom}
                    data-option={o.id}
                    onClick={() => setFigure(avec)}
                    className={cat.id === "couleur" ? "atelier-teinte" : "atelier-option"}
                    style={cat.id === "couleur" ? { ["--teinte" as string]: `#${o.id}` } : undefined}
                  >
                    {cat.id === "couleur" ? (
                      <span className="atelier-bille" aria-hidden="true" />
                    ) : (
                      <>
                        <FigureSvg figure={avec} cadrage={CADRAGE[cat.id] ?? "entier"} className="atelier-vignette" />
                        <span className="atelier-nom" aria-hidden="true">
                          {o.nom}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="atelier-actions flex flex-wrap gap-2.5">
              <button type="button" onClick={auHasard} className="candy-btn flex items-center gap-2 bg-card px-4 py-2 text-sm">
                <kbd className="atelier-touche atelier-touche--y" data-touche="manette">Y</kbd>
                <kbd className="atelier-touche atelier-touche--clavier" data-touche="clavier">R</kbd>
                Au hasard
              </button>
              <button type="button" onClick={demanderFermeture} className="candy-btn flex items-center gap-2 bg-card px-4 py-2 text-sm">
                <kbd className="atelier-touche atelier-touche--b" data-touche="manette">B</kbd>
                <kbd className="atelier-touche atelier-touche--clavier" data-touche="clavier">Échap</kbd>
                Annuler
              </button>
              <button
                type="button"
                onClick={() => void garder()}
                disabled={envoi}
                data-atelier-garder=""
                className="candy-btn flex flex-1 items-center justify-center gap-2 px-4 py-2 text-sm disabled:opacity-60"
                style={{ background: "var(--candy-gold)", color: "var(--candy-ink)", borderColor: "var(--candy-p1-deep)" }}
              >
                <kbd className="atelier-touche" data-touche="manette">
                  Start
                </kbd>
                {modifiee ? "Garder cette figure" : "Fermer"}
              </button>
            </div>
            <p
              role="status"
              className="min-h-[1.4em] text-sm font-bold"
              style={{ color: message?.erreur ? "var(--candy-lose-texte)" : "var(--candy-win-texte)" }}
            >
              {message?.texte}
            </p>
          </div>
        </div>

        <p className="flex flex-wrap gap-x-5 gap-y-1.5 border-t-2 border-dashed border-border pt-4 text-xs text-muted-foreground">
          <span data-touche="manette">
            <kbd className="atelier-touche atelier-touche--epaule">LB</kbd> <kbd className="atelier-touche atelier-touche--epaule">RB</kbd>{" "}
            catégorie
          </span>
          <span data-touche="manette">
            <kbd className="atelier-touche atelier-touche--a">A</kbd> choisir
          </span>
          <span data-touche="clavier">
            <kbd className="atelier-touche atelier-touche--clavier">Q</kbd> <kbd className="atelier-touche atelier-touche--clavier">E</kbd>{" "}
            catégorie
          </span>
          <span data-touche="clavier">
            <kbd className="atelier-touche atelier-touche--clavier">Entrée</kbd> choisir
          </span>
          <span data-touche="clavier">les flèches pour parcourir, un clic à côté pour fermer</span>
        </p>
      </div>

      {confirmer && (
        <div
          className="fixed inset-0 grid place-items-center bg-black/55 px-4"
          onPointerDown={(e) => {
            presseDehorsDeLaConfirmation.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (presseDehorsDeLaConfirmation.current && e.target === e.currentTarget) setConfirmer(false);
          }}
        >
          <div
            ref={confirmation}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${titreId}-quitter`}
            aria-describedby={`${titreId}-quitter-note`}
            onKeyDown={auClavierDeLaConfirmation}
            className="candy-card flex w-full max-w-sm flex-col gap-4 p-6 text-center"
          >
            <h3 id={`${titreId}-quitter`} className="text-xl font-black">
              Quitter sans garder&nbsp;?
            </h3>
            <p id={`${titreId}-quitter-note`} className="text-sm text-muted-foreground">
              Tu as changé ta figure sans la garder. En quittant, tu retrouves celle d&apos;avant.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                autoFocus
                data-gamepad-default=""
                onClick={() => setConfirmer(false)}
                className="candy-btn bg-card px-4 py-2.5 text-sm"
              >
                Continuer à la modifier
              </button>
              <button
                type="button"
                onClick={() => void garder()}
                disabled={envoi}
                className="candy-btn px-4 py-2.5 text-sm disabled:opacity-60"
                style={{ background: "var(--candy-gold)", color: "var(--candy-ink)", borderColor: "var(--candy-p1-deep)" }}
              >
                Garder et fermer
              </button>
              <button
                type="button"
                onClick={onFermer}
                className="candy-btn px-4 py-2.5 text-sm"
                style={{ background: "var(--candy-lose)", color: "var(--candy-ink)" }}
              >
                Quitter sans garder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

/**
 * Le cadrage des vignettes : le visage pour les yeux et la bouche, le drapeau
 * pour le badge — entier, il ferait quelques pixels —, la figure entière pour
 * le reste.
 */
const CADRAGE: Partial<Record<keyof Figure, Cadrage>> = {
  forme: "entier",
  yeux: "visage",
  bouche: "visage",
  coiffe: "entier",
  accessoire: "entier",
  badge: "badge",
};
