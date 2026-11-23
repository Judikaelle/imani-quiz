"use client";

import { useEffect, useRef, useState } from "react";
import { apresAvoirQuitte, marque, memeCible, type DesignateurDeVise, type Vise } from "@/lib/reveal/vise";

/**
 * Les briques communes aux panneaux du Banc.
 *
 * Elles vivaient dans le panneau des temps, qui était alors le seul. Depuis
 * que l'apparence, les placements et les animations ont le leur, les recopier
 * aurait fait quatre titres de section légèrement différents — c'est ainsi
 * qu'un panneau finit par ne plus ressembler aux autres.
 */
export function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.15em] text-muted-foreground">{titre}</h3>
      {children}
    </section>
  );
}

/**
 * Un curseur dont la valeur se voit directement sur la scène — une taille, un
 * décalage, une durée d'animation.
 *
 * Il ne désigne rien au survol, contrairement au curseur des temps : ce qu'il
 * change est sous les yeux, et un halo par-dessus masquerait justement le
 * changement qu'on cherche à juger.
 *
 * DEUX GESTES QUE LE CURSEUR SEUL NE DONNE PAS.
 *
 * Revenir au défaut : un curseur se pousse et ne se repousse jamais tout à
 * fait là où il était. On tâtonne, on s'éloigne, et il n'y a plus de chemin de
 * retour — sauf à se rappeler le nombre de départ. Un double-clic le remet, et
 * la teinte du curseur dit s'il y est.
 *
 * Saisir la valeur : viser 2400 ms au pixel près sur une piste de quatre
 * secondes demande une adresse que personne n'a. Un double-clic sur le nombre
 * l'ouvre à la frappe — c'est aussi le seul moyen de retomber exactement sur
 * la valeur d'hier.
 */
export function CurseurValeur({
  libelle,
  cle,
  quoi,
  valeur,
  onChange,
  min,
  max,
  pas,
  unite,
  defaut,
  cible,
  onVise,
  vise,
  employe = true,
}: {
  libelle: string;
  /**
   * Ce qui distingue ce curseur de ses homonymes.
   *
   * « durée » apparaît neuf fois dans le panneau des animations, « décalage
   * horizontal » quatre fois dans celui des placements. Sans préfixe, neuf
   * `<label for>` pointent le même champ : cliquer le libellé de la neuvième
   * animation déplace le curseur de la première, et un lecteur d'écran
   * annonce neuf fois la même chose.
   */
  cle?: string;
  quoi?: string;
  valeur: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  pas: number;
  /** « × » affiche un multiplicateur à deux décimales ; tout le reste suit le nombre. */
  unite: string;
  /** La valeur du profil par défaut. Absente, le double-clic n'a rien vers quoi revenir. */
  defaut?: number;
  /**
   * Ce que ce curseur change, pour le désigner sur la scène.
   *
   * Réservé aux réglages dont l'effet n'est PAS sous les yeux — une durée, qui
   * ne se voit qu'au moment où elle court. Une taille ou une teinte se passe
   * de halo : il masquerait justement ce qu'on cherche à juger.
   */
  cible?: Vise;
  onVise?: DesignateurDeVise;
  /** Ce qu'on survole ailleurs : si c'est ce curseur, il s'allume à son tour. */
  vise?: Vise;
  /** Le scénario affiché emploie-t-il ce réglage ? Sinon le curseur s'éteint. */
  employe?: boolean;
}) {
  const id = `v-${[cle, libelle].filter(Boolean).join("-").replace(/\s+/g, "-")}`;
  const [saisie, setSaisie] = useState<string | null>(null);
  const champ = useRef<HTMLInputElement>(null);

  // Le champ n'existe qu'une fois ouvert : on ne peut le sélectionner qu'après.
  useEffect(() => {
    if (saisie !== null) champ.current?.select();
  }, [saisie]);

  const valider = () => {
    // La virgule est ce qu'on tape sur un pavé numérique français.
    const lu = Number((saisie ?? "").replace(",", "."));
    if (Number.isFinite(lu)) onChange(Math.min(max, Math.max(min, lu)));
    setSaisie(null);
  };

  const affiche = unite === "×" ? `×${valeur.toFixed(2)}` : `${valeur} ${unite}`;
  const auDefaut = defaut !== undefined && valeur === defaut;

  // Le survol POUR LA SOURIS, le focus POUR LA MANETTE : son navigateur donne
  // le focus sans jamais survoler quoi que ce soit, et l'outil serait muet
  // pour qui règle une manette en main.
  // Un départ ne défait que SA PROPRE désignation : passer d'un curseur à un
  // bloc de la scène envoie une arrivée et un départ, et Firefox les envoie
  // dans cet ordre-là — un « rien » sec effaçait ce que l'arrivée venait de
  // poser. Voir apresAvoirQuitte.
  const designe = cible
    ? {
        onMouseEnter: () => onVise?.(cible),
        onMouseLeave: () => onVise?.((actuel) => apresAvoirQuitte(actuel, cible)),
        onFocus: () => onVise?.(cible),
        onBlur: () => onVise?.((actuel) => apresAvoirQuitte(actuel, cible)),
      }
    : {};

  return (
    // Éteint quand le scénario affiché n'emploie pas ce réglage : le tourner
    // ne montrerait rien, et on chercherait la panne du mauvais côté. « Le
    // pari perdu » a son propre décompte ; celui du déroulé ordinaire ne le
    // touche pas.
    <div
      className={`flex flex-col gap-0.5 rounded-lg${employe ? "" : " opacity-40"}${marque(cible ? memeCible(vise ?? null, cible) : false)}`}
      {...designe}
    >
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
        <label className="text-xs font-bold" htmlFor={id}>
          {libelle}
          {!employe && <span className="ml-1.5 font-normal text-muted-foreground">· hors de ce scénario</span>}
        </label>
        {saisie !== null ? (
          <input
            ref={champ}
            type="text"
            inputMode="decimal"
            value={saisie}
            aria-label={`${libelle}, valeur`}
            onChange={(e) => setSaisie(e.target.value)}
            onBlur={valider}
            onKeyDown={(e) => {
              if (e.key === "Enter") valider();
              // Échap rend la valeur d'avant : une saisie abandonnée ne doit
              // pas s'appliquer par le simple fait de quitter le champ.
              if (e.key === "Escape") setSaisie(null);
            }}
            className="w-20 rounded border-2 border-border bg-card px-1 py-0.5 text-right font-mono text-[calc(0.7rem*var(--echelle-texte,1))]"
            style={{ color: "var(--candy-gold)" }}
          />
        ) : (
          <output
            onDoubleClick={() => setSaisie(String(valeur))}
            title="Double-clic pour saisir la valeur"
            className="cursor-text font-mono text-[calc(0.7rem*var(--echelle-texte,1))]"
            style={{ color: "var(--candy-gold)" }}
          >
            {affiche}
          </output>
        )}
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={pas}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        onDoubleClick={() => defaut !== undefined && onChange(defaut)}
        title={defaut === undefined ? undefined : "Double-clic pour revenir au défaut"}
        style={{ accentColor: auDefaut ? "var(--muted-foreground)" : "var(--candy-gold)" }}
      />
      {quoi && <p className="text-[calc(0.65rem*var(--echelle-texte,1))] leading-snug text-muted-foreground">{quoi}</p>}
    </div>
  );
}

/**
 * Un champ de texte pour une valeur CSS libre — une couleur, une courbe.
 *
 * Libre à dessein : le banc doit pouvoir essayer ce qui n'existe pas encore
 * dans la palette ou dans les courbes déjà choisies, sans quoi il ne sert qu'à
 * choisir parmi ce qui est déjà décidé. Ce qui n'est pas utilisable se replie
 * sur le défaut à la fusion, plutôt que de peindre du vide.
 */
export function ChampCss({
  libelle,
  cle,
  quoi,
  valeur,
  onChange,
}: {
  libelle: string;
  /** Même rôle que sur le curseur : « courbe » ne désigne rien à lui seul, répété neuf fois. */
  cle?: string;
  quoi: string;
  valeur: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-black">{libelle}</span>
        <input
          type="text"
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          aria-label={cle ? `${libelle} — ${cle}` : libelle}
          className="w-40 rounded-lg border-2 border-border bg-card px-2 py-1 text-right font-mono text-[calc(0.7rem*var(--echelle-texte,1))]"
        />
      </span>
      <span className="text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">{quoi}</span>
    </label>
  );
}
