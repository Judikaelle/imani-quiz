"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { nomDeMatiere } from "@/lib/i18n/matieres";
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
 *
 * LA LISTE S'OUVRE EN FENÊTRE, PAR-DESSUS L'ÉCRAN, toutes les matières en
 * grille. Elle tombait sous son bouton, haute de seize lignes et défilant dans
 * sa boîte : depuis que la configuration tient dans l'écran (28 octobre 2026),
 * le bouton est en bas, et la liste serait passée sous la ligne de flottaison
 * — Pierre le craignait, « cela va faire scroller la page ou rendre difficile
 * la sélection ». En grille, une trentaine de matières tiennent d'un regard,
 * sans défiler, et la manette s'y déplace dans les deux sens.
 */
export function MatieresPicker({
  themes,
  value,
  onChange,
  disabled,
  sentinelles = [],
  etiquette,
  court = false,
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
  /**
   * Un bouton étroit — les manches des Playoffs, sept de front — : il dit
   * « Toutes » plutôt que « Toutes les matières », coupé à « Toutes l… ».
   * Son nom accessible garde le libellé entier.
   */
  court?: boolean;
}) {
  const langue = useLangue();
  const t = useT();
  const [ouvert, setOuvert] = useState(false);
  const declencheur = useRef<HTMLButtonElement>(null);
  const fenetre = useRef<HTMLDivElement>(null);
  /** L'appui a-t-il commencé sur le voile ? Un glisser qui finit dehors ne referme rien. */
  const appuiSurLeVoile = useRef(false);
  const id = useId();
  const sentinelle = sentinelles.find((s) => s.value === value) ?? null;
  const choisies = sentinelle ? [] : slugsDeMatieres(value);
  const nom = (slug: string) => {
    const theme = themes.find((x) => x.slug === slug);
    return theme && nomDeMatiere(theme.slug, theme.name, langue);
  };
  usePiegeAFocus(fenetre, ouvert);

  // Échap, B et le clic à côté referment : les trois gestes qu'on fait sans y
  // penser. Échap à la capture, et on arrête là : le menu de pause écoute Échap
  // sur la fenêtre, et sans cela une seule pression refermait ce choix *et*
  // ouvrait la pause par-dessus — un seul cran à la fois.
  useEffect(() => {
    if (!ouvert) return;
    const fermer = () => setOuvert(false);
    const echap = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      fermer();
    };
    document.addEventListener("keydown", echap, true);
    window.addEventListener("duel:fermer", fermer);
    return () => {
      document.removeEventListener("keydown", echap, true);
      window.removeEventListener("duel:fermer", fermer);
    };
  }, [ouvert]);

  const libelle = sentinelle ? sentinelle.label : libelleDesMatieres(value, nom, t);
  const titre = etiquette ?? t.quiz.choixDeMatieres.titre;

  const basculer = (slug: string) => {
    const suite = choisies.includes(slug) ? choisies.filter((s) => s !== slug) : [...choisies, slug];
    onChange(matieresEnTheme(suite));
  };

  return (
    <>
      <button
        ref={declencheur}
        type="button"
        disabled={disabled}
        onClick={() => setOuvert(true)}
        aria-expanded={ouvert}
        aria-controls={id}
        aria-label={etiquette ? t.quiz.choixDeMatieres.nomAccessible(etiquette, libelle) : undefined}
        className="flex w-full items-center justify-between gap-2 rounded-xl border-[3px] border-foreground/15 bg-card px-3 py-2 text-left text-sm font-semibold transition hover:border-foreground/35 disabled:opacity-50"
      >
        <span className="truncate">{court && !sentinelle && choisies.length === 0 ? t.quiz.choixDeMatieres.toutesCourt : libelle}</span>
        <span aria-hidden="true" className="shrink-0 text-xs opacity-60">
          ▼
        </span>
      </button>

      {ouvert &&
        createPortal(
          <div
            ref={fenetre}
            id={id}
            role="dialog"
            aria-modal="true"
            aria-label={titre}
            className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-4 py-6"
            onPointerDown={(e) => {
              appuiSurLeVoile.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && appuiSurLeVoile.current) setOuvert(false);
            }}
          >
            <div className="candy-card ui-arrivee flex max-h-full w-full max-w-4xl flex-col gap-4 overflow-y-auto p-5 text-left sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="candy-title text-3xl" style={{ color: "var(--candy-p1)" }}>
                  {titre}
                </h2>
                <CroixDeFermeture onFermer={() => setOuvert(false)} />
              </div>

              {/* Les choix qui ne sont pas des matières, en tête : revenir à
                  « tout » est le geste qu'on cherche après avoir coché trois
                  cases par curiosité. */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  autoFocus
                  data-gamepad-default=""
                  onClick={() => onChange(null)}
                  aria-pressed={choisies.length === 0 && !sentinelle}
                  className="candy-btn px-4 py-2 text-sm"
                  style={choisies.length === 0 && !sentinelle ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", color: "#06232c" } : undefined}
                >
                  {t.quiz.choixDeMatieres.toutes}
                </button>
                {sentinelles.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => onChange(s.value)}
                    aria-pressed={sentinelle?.value === s.value}
                    className="candy-btn px-4 py-2 text-sm"
                    style={sentinelle?.value === s.value ? { background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", color: "#06232c" } : undefined}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
                {themes.map((theme) => {
                  const coche = choisies.includes(theme.slug);
                  return (
                    <label
                      key={theme.slug}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-sm transition hover:bg-accent"
                      style={{ borderColor: coche ? "var(--candy-p1)" : "transparent" }}
                    >
                      <input
                        type="checkbox"
                        checked={coche}
                        onChange={() => basculer(theme.slug)}
                        className="size-4 shrink-0 accent-[var(--candy-p1)]"
                      />
                      <span className={`flex-1 truncate ${coche ? "font-black" : ""}`}>{nomDeMatiere(theme.slug, theme.name, langue)}</span>
                      {/* Le nombre de questions : choisir une matière qui n'en a que
                          six change la partie, et c'est ici qu'on peut le savoir. */}
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{theme.count}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-muted-foreground">{libelle}</p>
                <button
                  type="button"
                  onClick={() => setOuvert(false)}
                  className="candy-btn px-6 py-2.5 text-sm text-[var(--candy-ink)]"
                  style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
                >
                  {t.commun.valider}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
