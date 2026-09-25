"use client";

import { useEffect, useId, useRef, useState } from "react";
import { libelleDesMatieres, matieresEnTheme, slugsDeMatieres } from "@/lib/quiz/matieres";
import type { ThemeWithCount } from "@/lib/quiz/queries";

/**
 * Le choix des matières, à la case.
 *
 * C'était un pas-à-pas : une flèche à gauche, une flèche à droite, une matière
 * à la fois. Avec une trentaine de matières, en atteindre une demandait une
 * trentaine de clics, et en jouer deux était impossible. Une liste à cocher
 * dit tout ce qu'on peut prendre et ce qu'on a pris, d'un seul regard.
 *
 * Rien de coché veut dire tout le corpus — c'est la valeur par défaut, et
 * décocher la dernière matière y revient plutôt que de laisser une partie sans
 * question possible.
 */
export function MatieresPicker({
  themes,
  value,
  onChange,
  disabled,
  sentinelles = [],
  etiquette,
}: {
  themes: ThemeWithCount[];
  /** La colonne telle qu'elle sera stockée : slugs séparés par des virgules, ou null. */
  value: string | null;
  onChange: (theme: string | null) => void;
  disabled?: boolean;
  /**
   * Des choix qui ne sont pas des matières et s'excluent d'elles — « aléatoire
   * par manche », côté Playoffs. Cocher une matière les remplace, et
   * réciproquement : on ne tire pas au sort *et* on impose.
   */
  sentinelles?: { value: string; label: string }[];
  /**
   * Ce que le sélecteur règle — « Matières », « Manche 2 ».
   *
   * Il ne peut pas vivre dans un <label> autour : un bouton n'est pas un champ
   * que le libellé nomme, et le navigateur donnait alors « Matières » pour nom
   * accessible, en écrasant la sélection en cours. On le recolle donc au nom
   * du bouton, qui annonce le réglage *et* sa valeur.
   */
  etiquette?: string;
}) {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLDivElement>(null);
  const declencheur = useRef<HTMLButtonElement>(null);
  const id = useId();
  const sentinelle = sentinelles.find((s) => s.value === value) ?? null;
  const choisies = sentinelle ? [] : slugsDeMatieres(value);
  const nom = (slug: string) => themes.find((t) => t.slug === slug)?.name;

  // Un menu qui ne se referme qu'en rouvrant le même bouton finit par rester
  // ouvert par-dessus le reste : le clic à côté et la touche d'échappement
  // sont les deux gestes qu'on fait sans y penser.
  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: PointerEvent) => {
      if (!boite.current?.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // À la capture, et on arrête là : le menu de pause écoute Échap sur la
      // fenêtre, et sans cela une seule pression refermait ce menu *et*
      // ouvrait la pause par-dessus. Échap referme ce qui est au-dessus, un
      // seul cran à la fois.
      e.stopPropagation();
      setOuvert(false);
      // Le focus revient sur le bouton qui a ouvert le menu : le laisser où il
      // était renvoyait le curseur au début du document, et il fallait
      // retraverser l'écran pour revenir ici.
      declencheur.current?.focus();
    };
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", echap, true);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", echap, true);
    };
  }, [ouvert]);

  const libelle = sentinelle ? sentinelle.label : libelleDesMatieres(value, nom);

  const basculer = (slug: string) => {
    const suite = choisies.includes(slug) ? choisies.filter((s) => s !== slug) : [...choisies, slug];
    onChange(matieresEnTheme(suite));
  };

  return (
    <div ref={boite} className="relative">
      <button
        ref={declencheur}
        type="button"
        disabled={disabled}
        onClick={() => setOuvert((o) => !o)}
        aria-expanded={ouvert}
        aria-controls={id}
        aria-label={etiquette ? `${etiquette} : ${libelle}` : undefined}
        className="flex w-full items-center justify-between gap-2 rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-left text-sm font-semibold transition hover:border-foreground/35 disabled:opacity-50"
      >
        <span className="truncate">{libelle}</span>
        <span aria-hidden="true" className="shrink-0 text-xs opacity-60">
          {ouvert ? "▲" : "▼"}
        </span>
      </button>

      {ouvert && (
        <div
          id={id}
          className="ui-arrivee absolute left-0 right-0 top-[calc(100%+0.35rem)] z-30 max-h-64 overflow-y-auto rounded-xl border-[3px] border-foreground/15 bg-card p-1.5 shadow-xl"
        >
          {sentinelles.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => onChange(s.value)}
              className={`block w-full rounded-lg px-2.5 py-2 text-left text-sm font-black transition hover:bg-accent ${
                sentinelle?.value === s.value ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {sentinelle?.value === s.value ? "✓ " : ""}
              {s.label}
            </button>
          ))}
          {/* La sortie de secours, en tête : revenir à « tout » est le geste
              qu'on cherche après avoir coché trois cases par curiosité. */}
          <button
            type="button"
            onClick={() => onChange(null)}
            className={`mb-1 block w-full rounded-lg px-2.5 py-2 text-left text-sm font-black transition hover:bg-accent ${
              choisies.length === 0 && !sentinelle ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {choisies.length === 0 && !sentinelle ? "✓ " : ""}Toutes les matières
          </button>
          {themes.map((t) => {
            const coche = choisies.includes(t.slug);
            return (
              <label
                key={t.slug}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition hover:bg-accent"
              >
                <input
                  type="checkbox"
                  checked={coche}
                  onChange={() => basculer(t.slug)}
                  className="size-4 shrink-0 accent-[var(--candy-p1)]"
                />
                <span className={`flex-1 truncate ${coche ? "font-black" : ""}`}>{t.name}</span>
                {/* Le nombre de questions : choisir une matière qui n'en a que
                    six change la partie, et c'est ici qu'on peut le savoir. */}
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t.count}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
