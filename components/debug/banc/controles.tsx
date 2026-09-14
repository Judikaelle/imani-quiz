"use client";

import { useEffect, useRef, useState } from "react";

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
      <h3 className="text-[0.65rem] font-black uppercase tracking-[0.15em] text-muted-foreground">{titre}</h3>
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

  return (
    <div className="flex flex-col gap-0.5">
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
        <label className="text-xs font-bold" htmlFor={id}>
          {libelle}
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
            className="w-20 rounded border-2 border-border bg-card px-1 py-0.5 text-right font-mono text-[0.7rem]"
            style={{ color: "var(--candy-gold)" }}
          />
        ) : (
          <output
            onDoubleClick={() => setSaisie(String(valeur))}
            title="Double-clic pour saisir la valeur"
            className="cursor-text font-mono text-[0.7rem]"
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
      {quoi && <p className="text-[0.65rem] leading-snug text-muted-foreground">{quoi}</p>}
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
          className="w-40 rounded-lg border-2 border-border bg-card px-2 py-1 text-right font-mono text-[0.7rem]"
        />
      </span>
      <span className="text-[0.7rem] text-muted-foreground">{quoi}</span>
    </label>
  );
}
